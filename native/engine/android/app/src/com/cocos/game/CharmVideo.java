package com.cocos.game;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import com.cocos.lib.GlobalObject;
import com.google.android.gms.ads.*;
import com.google.android.ump.*;
import tech.zhongbei.pindou.BuildConfig;
import com.google.android.gms.ads.rewarded.*;

// All SDK interactions run on the UI thread. Cocos polls receipts without calling JS from callbacks.
public final class CharmVideo {
    private static final String UNIT = BuildConfig.REWARD_ID;
    private static final Handler main = new Handler(Looper.getMainLooper());
    private static volatile RewardedAd cached;
    private static volatile long loaded;
    private static volatile String showing = "";
    private static boolean loading;
    private static boolean started;
    private static boolean updating, wanted;
    private static volatile boolean allowed, optionsRequired;
    private static int generation;

    private static void consent(Activity a, boolean options) {
        if (updating || !showing.isEmpty() || a.isFinishing() || a.isDestroyed()) return;
        updating = true;
        allowed = false;
        cached = null;
        generation++;
        loading = false;
        ConsentInformation info = UserMessagingPlatform.getConsentInformation(a);
        ConsentForm.OnConsentFormDismissedListener done = error -> {
            updating = false;
            optionsRequired = info.getPrivacyOptionsRequirementStatus()
                    == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
            allowed = error == null && info.canRequestAds();
            if (allowed && wanted) load(a);
        };
        try {
            if (options) {
                UserMessagingPlatform.showPrivacyOptionsForm(a, done);
            } else {
                info.requestConsentInfoUpdate(a, new ConsentRequestParameters.Builder().build(),
                    () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(a, done),
                    error -> done.onConsentFormDismissed(error));
            }
        } catch (RuntimeException error) { updating = false; }
    }

    private static boolean ready() {
        return allowed && cached != null && showing.isEmpty() && SystemClock.elapsedRealtime() - loaded < 3300000;
    }

    private static void load(Activity activity) {
        wanted = true;
        if (!allowed && !updating) { consent(activity, false); return; }
        if (!allowed || loading || ready() || !showing.isEmpty() || activity.isDestroyed()) return;
        final int request = generation;
        loading = true;
        wanted = false;
        try {
            if (!started) {
                started = true;
                MobileAds.initialize(activity.getApplicationContext());
            }
            RewardedAd.load(activity, UNIT, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
                @Override public void onAdLoaded(RewardedAd ad) {
                    if (request != generation) return;
                    loaded = SystemClock.elapsedRealtime();
                    cached = ad;
                    loading = false;
                }
                @Override public void onAdFailedToLoad(LoadAdError error) {
                    if (request != generation) return;
                    cached = null;
                    loading = false;
                }
            });
        } catch (RuntimeException ex) { loading = false; }
    }

    private static void finish(String id) {
        if (showing.equals(id)) showing = "";
    }

    public static String perform(String op, String id) {
        Activity a = GlobalObject.getActivity();
        if (a == null) return "";
        SharedPreferences receipt = a.getSharedPreferences("charm.video", 0);
        switch (op) {
            case "consent": main.post(() -> consent(a, false)); return "ok";
            case "optionsRequired": return optionsRequired ? "yes" : "";
            case "options": main.post(() -> consent(a, true)); return "ok";
            case "load": main.post(() -> load(a)); return "ok";
            case "ready": return ready() ? "yes" : "";
            case "status":
                if (id.equals(showing)) return "showing";
                return id.equals(receipt.getString("earned", "")) ? "earned" : "closed";
            case "show":
                if (!ready() || id.isEmpty()) return "";
                RewardedAd ad = cached;
                cached = null;
                showing = id;
                main.post(() -> {
                    if (!allowed || ad == null || a.isFinishing() || a.isDestroyed()) { finish(id); return; }
                    try {
                        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                            @Override public void onAdDismissedFullScreenContent() {
                                main.postDelayed(() -> finish(id), 750);
                            }
                            @Override public void onAdFailedToShowFullScreenContent(AdError error) { finish(id); }
                        });
                        ad.show(a, reward -> {
                            if (showing.equals(id)) receipt.edit().putString("earned", id).commit();
                        });
                    } catch (RuntimeException ex) { finish(id); }
                });
                return "ok";
            default: return "";
        }
    }
}
