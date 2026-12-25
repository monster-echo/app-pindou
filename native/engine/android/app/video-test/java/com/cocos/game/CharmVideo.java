package com.cocos.game;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import com.cocos.lib.GlobalObject;
import com.google.android.gms.ads.*;
import com.google.android.gms.ads.rewarded.*;

// Debug and preview source sets only. The official sample placement never serves production inventory.
public final class CharmVideo {
    private static final String UNIT = "ca-app-pub-3940256099942544/5224354917";
    private static final Handler main = new Handler(Looper.getMainLooper());
    private static volatile RewardedAd cached;
    private static volatile long loaded;
    private static volatile String showing = "";
    private static boolean loading;
    private static boolean started;

    private static boolean ready() {
        return cached != null && showing.isEmpty() && SystemClock.elapsedRealtime() - loaded < 3300000;
    }

    private static void load(Activity activity) {
        if (loading || ready() || !showing.isEmpty() || activity.isDestroyed()) return;
        loading = true;
        try {
            if (!started) {
                started = true;
                MobileAds.initialize(activity.getApplicationContext());
            }
            RewardedAd.load(activity, UNIT, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
                @Override public void onAdLoaded(RewardedAd ad) {
                    loaded = SystemClock.elapsedRealtime();
                    cached = ad;
                    loading = false;
                }
                @Override public void onAdFailedToLoad(LoadAdError error) {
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
                    if (a.isFinishing() || a.isDestroyed()) { finish(id); return; }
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
