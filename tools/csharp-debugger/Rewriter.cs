using System.Reflection;
using System.Reflection.Metadata;
using System.Text.Json;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;

namespace CompilerOTG;

public sealed class DebugSource : CSharpSyntaxRewriter
{
    readonly SemanticModel model;
    readonly HashSet<int> lines = [];
    DebugSource(SemanticModel model) { this.model = model; }

    static unsafe MetadataReference? Reference(Assembly assembly)
    {
        if (assembly.IsDynamic || !assembly.TryGetRawMetadata(out byte* bytes, out int length)) return null;
        return AssemblyMetadata.Create(ModuleMetadata.CreateFromMetadata((IntPtr)bytes, length)).GetReference();
    }

    public static string Instrument(string source)
    {
        var tree = CSharpSyntaxTree.ParseText(source, path: "Program.cs");
        var references = AppDomain.CurrentDomain.GetAssemblies().Select(Reference).OfType<MetadataReference>();
        var compilation = CSharpCompilation.Create("DebugAnalysis", [tree], references,
            new CSharpCompilationOptions(OutputKind.ConsoleApplication));
        var model = compilation.GetSemanticModel(tree);
        var root = tree.GetRoot();
        foreach (var node in root.DescendantNodes())
        {
            if (node is AwaitExpressionSyntax or YieldStatementSyntax or LockStatementSyntax
                or AnonymousFunctionExpressionSyntax or QueryExpressionSyntax or UnsafeStatementSyntax
                or FixedStatementSyntax or StackAllocArrayCreationExpressionSyntax
                or ImplicitStackAllocArrayCreationExpressionSyntax or CatchFilterClauseSyntax
                or ConstructorDeclarationSyntax or DestructorDeclarationSyntax or OperatorDeclarationSyntax
                or ConversionOperatorDeclarationSyntax or AccessorDeclarationSyntax
                or GotoStatementSyntax or LabeledStatementSyntax)
                throw Unsupported(node, "async, lambdas, queries, locks, unsafe code, custom constructors/accessors and exception filters");
            if (node is MethodDeclarationSyntax method &&
                (method.Modifiers.Any(token => token.IsKind(SyntaxKind.VirtualKeyword) || token.IsKind(SyntaxKind.OverrideKeyword)
                    || token.IsKind(SyntaxKind.AbstractKeyword) || token.IsKind(SyntaxKind.PartialKeyword))
                    || method.ExplicitInterfaceSpecifier != null || method.Body == null && method.ExpressionBody == null))
                throw Unsupported(node, "virtual, interface, abstract and partial methods");
            if (node is ParameterSyntax parameter && parameter.Modifiers.Count > 0)
                throw Unsupported(node, "ref/out/in/params parameters");
            if (node is PropertyDeclarationSyntax { ExpressionBody: not null })
                throw Unsupported(node, "expression-bodied properties");
            if (node is IdentifierNameSyntax name && name.Identifier.ValueText == "__CotgDebug")
                throw Unsupported(node, "the reserved __CotgDebug helper name");
            if (node is IdentifierNameSyntax identifier
                && model.GetSymbolInfo(identifier).Symbol is IMethodSymbol symbol
                && symbol.DeclaringSyntaxReferences.Length > 0
                && symbol.MethodKind is MethodKind.Ordinary or MethodKind.LocalFunction
                && !(identifier.Parent is InvocationExpressionSyntax invocation && invocation.Expression == identifier)
                && !(identifier.Parent is MemberAccessExpressionSyntax member
                     && member.Parent is InvocationExpressionSyntax call && call.Expression == member))
                throw Unsupported(node, "user-method delegates and method groups");
        }
        if (root.DescendantTrivia(descendIntoTrivia: true).Any(trivia => trivia.IsKind(SyntaxKind.LineDirectiveTrivia)))
            throw new InvalidOperationException("Debug does not support user #line directives. Use normal Run.");
        var rewriter = new DebugSource(model);
        var result = rewriter.Visit(root)!;
        return JsonSerializer.Serialize(new { source = result.NormalizeWhitespace().ToFullString(), lines = rewriter.lines.Order().ToArray() });
    }

    static Exception Unsupported(SyntaxNode node, string feature) =>
        new InvalidOperationException($"C# Debug does not support {feature} (line {node.GetLocation().GetLineSpan().StartLinePosition.Line + 1}). Use normal Run.");

    StatementSyntax Checkpoint(SyntaxNode location, StatementSyntax? flow = null, int? lookupPosition = null)
    {
        var position = location.GetLocation().GetLineSpan().StartLinePosition;
        int line = position.Line + 1, column = position.Character + 1;
        lines.Add(line);
        var assigned = flow == null ? null : model.AnalyzeDataFlow(flow)?.DefinitelyAssignedOnEntry;
        int scopePosition = lookupPosition ?? location.SpanStart;
        var names = model.LookupSymbols(scopePosition)
            .Where(symbol => symbol is IParameterSymbol || symbol is ILocalSymbol local &&
                local.DeclaringSyntaxReferences.All(syntax => syntax.Span.Start < scopePosition)
                && assigned != null && assigned.Value.Contains(symbol))
            .Where(symbol => symbol switch {
                ILocalSymbol local => !local.Type.IsRefLikeType && local.RefKind == RefKind.None,
                IParameterSymbol parameter => !parameter.Type.IsRefLikeType && parameter.RefKind == RefKind.None,
                _ => false
            }).Select(symbol => symbol.Name).Distinct().Take(80).ToArray();
        string labels = string.Join(",", names.Select(name => JsonSerializer.Serialize(name)));
        string values = string.Join(",", names.Select(name => "@" + name));
        return SyntaxFactory.ParseStatement(
            $"await global::__CotgDebug.Hit({line},{column},new string[]{{{labels}}},new object?[]{{{values}}});")
            .WithLeadingTrivia(SyntaxFactory.ParseLeadingTrivia($"\n#line {line} \"Program.cs\"\n"));
    }

    StatementSyntax WithPoint(StatementSyntax original, StatementSyntax rewritten)
    {
        if (original is BlockSyntax or LocalFunctionStatementSyntax) return rewritten;
        return SyntaxFactory.Block(Checkpoint(original, original), Mapped(original, rewritten));
    }

    static StatementSyntax Mapped(SyntaxNode original, StatementSyntax rewritten) =>
        rewritten.WithLeadingTrivia(rewritten.GetLeadingTrivia().AddRange(SyntaxFactory.ParseLeadingTrivia(
            $"\n#line {original.GetLocation().GetLineSpan().StartLinePosition.Line + 1} \"Program.cs\"\n")));

    public override SyntaxNode? VisitBlock(BlockSyntax node)
    {
        var statements = new List<StatementSyntax>();
        foreach (var statement in node.Statements)
        {
            if (statement is not BlockSyntax and not LocalFunctionStatementSyntax)
                statements.Add(Checkpoint(statement, statement));
            statements.Add(Mapped(statement, (StatementSyntax)Visit(statement)!));
        }
        return node.WithStatements(SyntaxFactory.List(statements));
    }

    public override SyntaxNode? VisitCompilationUnit(CompilationUnitSyntax node)
    {
        var members = new List<MemberDeclarationSyntax>();
        foreach (var member in node.Members)
        {
            if (member is GlobalStatementSyntax global && global.Statement is not LocalFunctionStatementSyntax)
            {
                members.Add(SyntaxFactory.GlobalStatement(Checkpoint(global.Statement, global.Statement)));
                members.Add(global.WithStatement(Mapped(global.Statement, (StatementSyntax)Visit(global.Statement)!)));
            }
            else members.Add((MemberDeclarationSyntax)Visit(member)!);
        }
        return node.WithMembers(SyntaxFactory.List(members));
    }

    public override SyntaxNode? VisitInvocationExpression(InvocationExpressionSyntax node)
    {
        var rewritten = (ExpressionSyntax)base.VisitInvocationExpression(node)!;
        if (model.GetSymbolInfo(node).Symbol is IMethodSymbol symbol
            && symbol.DeclaringSyntaxReferences.Length > 0
            && symbol.MethodKind is MethodKind.Ordinary or MethodKind.LocalFunction)
            return SyntaxFactory.ParenthesizedExpression(SyntaxFactory.AwaitExpression(rewritten));
        return rewritten;
    }

    public override SyntaxNode? VisitExpressionStatement(ExpressionStatementSyntax node)
    {
        var result = (ExpressionStatementSyntax)base.VisitExpressionStatement(node)!;
        return result.Expression is ParenthesizedExpressionSyntax { Expression: AwaitExpressionSyntax awaited }
            ? result.WithExpression(awaited) : result;
    }

    static TypeSyntax AsyncType(TypeSyntax type) => SyntaxFactory.ParseTypeName(
        type is PredefinedTypeSyntax predefined && predefined.Keyword.IsKind(SyntaxKind.VoidKeyword)
            ? "global::System.Threading.Tasks.Task"
            : $"global::System.Threading.Tasks.Task<{type.WithoutTrivia()}>");

    static StatementSyntax ExpressionBodyStatement(ExpressionSyntax expression, bool isVoid) =>
        expression is ThrowExpressionSyntax thrown ? SyntaxFactory.ThrowStatement(thrown.Expression)
        : isVoid ? SyntaxFactory.ExpressionStatement(
            expression is ParenthesizedExpressionSyntax { Expression: AwaitExpressionSyntax awaited } ? awaited : expression)
        : SyntaxFactory.ReturnStatement(expression);

    public override SyntaxNode? VisitMethodDeclaration(MethodDeclarationSyntax node)
    {
        var result = (MethodDeclarationSyntax)base.VisitMethodDeclaration(node)!;
        if (node.ExpressionBody != null)
        {
            var expression = result.ExpressionBody!.Expression;
            bool isVoid = node.ReturnType is PredefinedTypeSyntax type && type.Keyword.IsKind(SyntaxKind.VoidKeyword);
            result = result.WithBody(SyntaxFactory.Block(Checkpoint(node.ExpressionBody.Expression),
                Mapped(node.ExpressionBody.Expression, ExpressionBodyStatement(expression, isVoid))))
                .WithExpressionBody(null).WithSemicolonToken(default);
        }
        return result.WithReturnType(AsyncType(node.ReturnType))
            .WithModifiers(result.Modifiers.Add(SyntaxFactory.Token(SyntaxKind.AsyncKeyword)));
    }

    public override SyntaxNode? VisitLocalFunctionStatement(LocalFunctionStatementSyntax node)
    {
        var result = (LocalFunctionStatementSyntax)base.VisitLocalFunctionStatement(node)!;
        if (node.ExpressionBody != null)
        {
            bool isVoid = node.ReturnType is PredefinedTypeSyntax type && type.Keyword.IsKind(SyntaxKind.VoidKeyword);
            result = result.WithBody(SyntaxFactory.Block(Checkpoint(node.ExpressionBody.Expression),
                Mapped(node.ExpressionBody.Expression, ExpressionBodyStatement(result.ExpressionBody!.Expression, isVoid))))
                .WithExpressionBody(null).WithSemicolonToken(default);
        }
        return result.WithReturnType(AsyncType(node.ReturnType))
            .WithModifiers(result.Modifiers.Add(SyntaxFactory.Token(SyntaxKind.AsyncKeyword)));
    }

    StatementSyntax LoopBody(SyntaxNode loop, StatementSyntax original, StatementSyntax rewritten) =>
        SyntaxFactory.Block(Checkpoint(loop, original, original.SpanStart), WithPoint(original, rewritten));
    public override SyntaxNode? VisitForStatement(ForStatementSyntax node)
    {
        var result = (ForStatementSyntax)base.VisitForStatement(node)!;
        return result.WithStatement(LoopBody(node, node.Statement, result.Statement));
    }
    public override SyntaxNode? VisitWhileStatement(WhileStatementSyntax node)
    {
        var result = (WhileStatementSyntax)base.VisitWhileStatement(node)!;
        return result.WithStatement(LoopBody(node, node.Statement, result.Statement));
    }
    public override SyntaxNode? VisitDoStatement(DoStatementSyntax node)
    {
        var result = (DoStatementSyntax)base.VisitDoStatement(node)!;
        return result.WithStatement(LoopBody(node, node.Statement, result.Statement));
    }
    public override SyntaxNode? VisitForEachStatement(ForEachStatementSyntax node)
    {
        var result = (ForEachStatementSyntax)base.VisitForEachStatement(node)!;
        return result.WithStatement(LoopBody(node, node.Statement, result.Statement));
    }
    public override SyntaxNode? VisitForEachVariableStatement(ForEachVariableStatementSyntax node)
    {
        var result = (ForEachVariableStatementSyntax)base.VisitForEachVariableStatement(node)!;
        return result.WithStatement(LoopBody(node, node.Statement, result.Statement));
    }
    public override SyntaxNode? VisitIfStatement(IfStatementSyntax node)
    {
        var result = (IfStatementSyntax)base.VisitIfStatement(node)!;
        return result.WithStatement(WithPoint(node.Statement, result.Statement));
    }
    public override SyntaxNode? VisitElseClause(ElseClauseSyntax node)
    {
        var result = (ElseClauseSyntax)base.VisitElseClause(node)!;
        return result.WithStatement(WithPoint(node.Statement, result.Statement));
    }
    public override SyntaxNode? VisitSwitchSection(SwitchSectionSyntax node)
    {
        var statements = new List<StatementSyntax>();
        foreach (var statement in node.Statements)
        {
            if (statement is not BlockSyntax and not LocalFunctionStatementSyntax)
                statements.Add(Checkpoint(statement, statement));
            statements.Add(Mapped(statement, (StatementSyntax)Visit(statement)!));
        }
        return node.WithStatements(SyntaxFactory.List(statements));
    }
}
