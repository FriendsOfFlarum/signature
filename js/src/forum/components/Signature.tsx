import Component, { ComponentAttrs } from 'flarum/common/Component';
import User from 'flarum/common/models/User';
import app from 'flarum/forum/app';
import Button from 'flarum/common/components/Button';
import classList from 'flarum/common/utils/classList';
import extractText from 'flarum/common/utils/extractText';
import generateElementId from 'flarum/common/utils/generateElementId';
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
  limitsId = generateElementId();

  oninit(vnode: Mithril.Vnode<SignatureAttrs, this>) {
    super.oninit(vnode);
    this.user = vnode.attrs.user;
    this.signatureState = this.attrs.state || new SignatureState();
    this.resetContent();
  }

  view() {
    const { editing } = this.signatureState;

    return <div className={classList('Signature', { editing })}>{editing ? this.renderEditor() : this.renderSignature()}</div>;
  }

  renderEditor() {
    if (!this.canEdit()) {
      return null;
    }

    return (
      <>
        <div className="SignatureEditor" inert={this.loading}>
          <SignatureEditor
            value={this.signatureState.content()}
            onchange={this.onchange.bind(this)}
            placeholder={extractText(app.translator.trans('fof-signature.forum.editor.placeholder'))}
            composer={this.signatureState}
            disabled={this.loading}
            isDirty={this.isDirty.bind(this)}
            limitsId={this.limitsId}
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
      <div id={this.limitsId} className={classList('SignatureEditor-limits', { 'SignatureEditor-limits--exceeded': count > max })}>
        {app.translator.trans('fof-signature.forum.editor.limits', { count, max, images })}
      </div>
    );
  }

  renderSignature() {
    const isOwn = this.user === app.session.user;

    return (
      <div className="Signature-content" onclick={this.edit.bind(this)}>
        {this.user.signature() ? (
          m.trust(this.user.signatureHtml())
        ) : (
          <p>{app.translator.trans(`fof-signature.forum.profile.${isOwn && this.canEdit() ? 'click' : 'empty'}`)}</p>
        )}
      </div>
    );
  }

  canEdit() {
    return this.user.canEditSignature() && !this.attrs.readonly;
  }

  isDirty() {
    // Saving sets the new signature on the user before the server has accepted it.
    return this.loading || this.signatureState.content() !== (this.user.signature() || '');
  }

  resetContent() {
    this.signatureState.setContent(Stream(this.user.signature() || ''));
  }

  onchange(value: string) {
    this.signatureState.content(value);
    m.redraw();
  }

  edit(e: MouseEvent) {
    if (!this.canEdit() || (e.target as HTMLElement).closest('a')) {
      return;
    }

    this.resetContent();
    this.signatureState.toggleEditing();
  }

  cancel() {
    if (this.isDirty() && !confirm(extractText(app.translator.trans('core.forum.composer_edit.discard_confirmation')))) {
      return;
    }

    this.resetContent();
    this.signatureState.toggleEditing();
  }

  save() {
    if (this.loading || !this.signatureState.editor) {
      return;
    }

    this.loading = true;

    this.user.save({ signature: this.signatureState.content() }).then(this.onsaved.bind(this), this.loaded.bind(this));
  }

  onsaved() {
    this.resetContent();
    this.signatureState.toggleEditing();
    app.alerts.show({ type: 'success' }, app.translator.trans('fof-signature.forum.editor.saved'));
    this.loaded();
  }

  loaded() {
    this.loading = false;
    m.redraw();
  }
}
