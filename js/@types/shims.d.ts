import 'flarum/common/models/User';

declare module 'flarum/common/models/User' {
  export default interface User {
    signature(): string | null;
    signatureHtml(): string | null;
    canEditSignature(): boolean;
    canHaveSignature(): boolean;
  }
}

declare module 'flarum/forum/components/CommentPost' {
  export default interface CommentPost {
    signatureState: import('../src/forum/states/SignatureState').default;
  }
}
