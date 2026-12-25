import { native, sys } from 'cc';

// Native SDKs own consent and video receipts. The web build never issues a reward.
export class RewardVideo {
    private enabled = false;
    private call(op: string, token = ''): string {
        if (!sys.isNative) return '';
        try {
            if (sys.os === sys.OS.ANDROID)
                return native.reflection.callStaticMethod(
                    'com/cocos/game/CharmVideo',
                    'perform',
                    '(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;',
                    op,
                    token,
                );
            if (sys.os === sys.OS.IOS)
                return native.reflection.callStaticMethod('CharmVideo', 'perform:token:', op, token);
        } catch {}
        return '';
    }
    consent() {
        this.call('consent');
    }
    needsOptions() {
        return this.call('optionsRequired') === 'yes';
    }
    options() {
        this.call('options');
    }
    load() {
        this.enabled = this.call('load') === 'ok';
    }
    ready() {
        return this.enabled && this.call('ready') === 'yes';
    }
    show(token: string) {
        return this.ready() && this.call('show', token) === 'ok';
    }
    status(token: string) {
        return this.call('status', token);
    }
}
