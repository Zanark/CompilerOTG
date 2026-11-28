declare module 'js-interpreter' {
  export type Value = string | number | boolean | null | undefined | ObjectValue;
  export interface ObjectValue {
    class?: string;
    properties: Record<string, Value>;
    getter?: Record<string, unknown>;
  }
  export interface Scope { object: ObjectValue; parentScope?: Scope }
  export interface State { node: { type: string; start?: number; loc?: { source?: string } }; scope: Scope }
  export default class Interpreter {
    constructor(source: string, initialize?: (interpreter: Interpreter, global: ObjectValue) => void);
    step(): boolean;
    getStateStack(): State[];
    setProperty(object: ObjectValue, name: string, value: Value): void;
    createNativeFunction(callback: (...values: Value[]) => Value): ObjectValue;
    nativeToPseudo(value: object): ObjectValue;
  }
}
