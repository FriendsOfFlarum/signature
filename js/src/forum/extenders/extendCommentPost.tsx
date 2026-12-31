import app from 'flarum/forum/app';
import { extend } from 'flarum/common/extend';
import CommentPost from 'flarum/forum/components/CommentPost';
import Signature from '../components/Signature';
import SignatureState from '../states/SignatureState';
import shouldRenderSignatureOnPost from '../utils/signatureVisibility';

export default function extendCommentPost() {
  extend(CommentPost.prototype, 'oninit', function () {
    this.signatureState = new SignatureState();

    // Posts skip redraws. A new object each time makes this one redraw while its signature is edited.
    this.subtree.check(() => this.signatureState.editing && {});
  });

  extend(CommentPost.prototype, 'content', function (content) {
    const post = this.attrs.post;

    if (!shouldRenderSignatureOnPost(post, this.revealContent, this.signatureState.editing)) {
      return;
    }

    const allowInlineEditing = app.forum.attribute<boolean>('allowInlineEditing') || false;

    content.push(
      <div className="Post-signature">
        <Signature user={post.user()!} state={this.signatureState} readonly={!allowInlineEditing} />
      </div>
    );
  });
}
