import Component, { ComponentAttrs } from 'flarum/common/Component';
import User from 'flarum/common/models/User';
import app from 'flarum/forum/app';
import Button from 'flarum/common/components/Button';
import classList from 'flarum/common/utils/classList';
import extractText from 'flarum/common/utils/extractText';
import Stream from 'flarum/common/utils/Stream';
import SignatureState from '../states/SignatureState';
import SignatureEditor from './SignatureEditor';
import type Mithril from 'mithril';

interface SignatureAttrs extends ComponentAttrs {
  user: User;
  readonly?: boolean;
  state?: SignatureState;
}

export default class Signature extends Component<SignatureAttrs> {
  signatureState!: SignatureState;
  user!: User;
  loading: boolean = false;

  oninit(vnode: Mithril.Vnode<SignatureAttrs, this>) {
    super.oninit(vnode);
    this.user = vnode.attrs.user;
    this.signatureState = this.attrs.state || new SignatureState();
    this.signatureState.setContent(Stream(this.user.signature() || ''));
  }

  view() {
    return <div className={classList('Signature', { editing: this.signatureState.editing })}>{this.content()}</div>;
  }

  content() {
    if (this.signatureState.editing) {
      return this.renderEditor();
    }

    return this.renderSignature();
  }

  renderEditor() {
    if (!this.canEdit()) {
      return null;
    }

    return (
      <>
        <div className="SignatureEditor">
          <SignatureEditor
            value={this.signatureState.content()}
            onchange={this.onchange.bind(this)}
            placeholder={extractText(app.translator.trans('fof-signature.forum.editor.placeholder'))}
            composer={this.signatureState}
            disabled={this.loading}
            isDirty={this.isDirty.bind(this)}
            onsubmit={this.save.bind(this)}
          />
        </div>
        <div className="SignatureEditor-footer">
          {this.renderLimits()}
          <div className="SignatureEditor-buttons">
            <Button className="Button" disabled={this.loading} onclick={this.cancel.bind(this)}>
              {app.translator.trans('fof-signature.forum.buttons.cancel')}
            </Button>
            <Button className="Button Button--primary" loading={this.loading} onclick={this.save.bind(this)}>
              {app.translator.trans('fof-signature.forum.buttons.save')}
            </Button>
          </div>
        </div>
      </>
    );
  }

  renderLimits() {
    // The server counts characters, not UTF-16 units, so an emoji is one.
    const count = Array.from(this.signatureState.content()).length;
    const max = app.forum.attribute<number>('signatureMaxLength');
    const images = app.forum.attribute<number>('signatureMaxImages');

    return (
      <div id="signature-limits" className={classList('SignatureEditor-limits', { 'SignatureEditor-limits--exceeded': count > max })}>
        {app.translator.trans('fof-signature.forum.editor.limits', { count, max, images })}
      </div>
    );
  }

  renderSignature() {
    if (this.user.signature()) {
      return (
        <div className="Signature-content" onclick={this.edit.bind(this)}>
          {m.trust(this.user.signatureHtml())}
        </div>
      );
    }

    const isOwn = this.user === app.session.user;

    return (
      <div className="Signature-content" onclick={this.edit.bind(this)}>
        <p>{app.translator.trans(`fof-signature.forum.profile.${isOwn && this.canEdit() ? 'click' : 'empty'}`)}</p>
      </div>
    );
  }

  canEdit() {
    return this.user.canEditSignature() && !this.attrs.readonly;
  }

  isDirty() {
    return this.signatureState.content() !== (this.user.signature() || '');
  }

  onchange(value: string) {
    this.signatureState.content(value);
    m.redraw();
  }

  edit(e: MouseEvent) {
    if (!this.canEdit() || (e.target as HTMLElement).closest('a')) {
      return;
    }

    this.signatureState.toggleEditing();
  }

  cancel() {
    if (this.isDirty() && !confirm(extractText(app.translator.trans('core.forum.composer_edit.discard_confirmation')))) {
      return;
    }

    this.signatureState.setContent(Stream(this.user.signature() || ''));
    this.signatureState.toggleEditing();
  }

  save() {
    if (this.loading) {
      return;
    }

    this.loading = true;

    this.user.save({ signature: this.signatureState.content() }).then(this.onsaved.bind(this), this.loaded.bind(this));
  }

  onsaved() {
    this.signatureState.toggleEditing();
    app.alerts.show({ type: 'success' }, app.translator.trans('fof-signature.forum.editor.saved'));
    this.loaded();
  }

  loaded() {
    this.loading = false;
    m.redraw();
  }
}
