import app from 'flarum/forum/app';
import TextEditor from 'flarum/common/components/TextEditor';
import extractText from 'flarum/common/utils/extractText';
import type { ComponentAttrs } from 'flarum/common/Component';
import type Mithril from 'mithril';

interface SignatureEditorAttrs extends ComponentAttrs {
  isDirty: () => boolean;
  limitsId: string;
}

export default class SignatureEditor extends TextEditor {
  // Core's ConfirmDocumentUnload only loads with the composer, so it isn't available here.
  confirmUnload = (e: BeforeUnloadEvent) => {
    if ((this.attrs as SignatureEditorAttrs).isDirty()) {
      e.preventDefault();
    }
  };

  oncreate(vnode: Mithril.VnodeDOM<ComponentAttrs, this>) {
    super.oncreate(vnode);

    window.addEventListener('beforeunload', this.confirmUnload);
  }

  onremove(vnode: Mithril.VnodeDOM<ComponentAttrs, this>) {
    super.onremove(vnode);

    window.removeEventListener('beforeunload', this.confirmUnload);
  }

  onbuild() {
    super.onbuild();

    this.$('.TextEditor-editor')
      .attr({
        'aria-label': extractText(app.translator.trans('fof-signature.forum.settings.heading')),
        'aria-describedby': (this.attrs as SignatureEditorAttrs).limitsId,
      })
      .trigger('focus');
  }

  controlItems() {
    const items = super.controlItems();

    // Core moves its submit button into the page header on phones, away from the signature.
    items.remove('submit');

    return items;
  }
}
