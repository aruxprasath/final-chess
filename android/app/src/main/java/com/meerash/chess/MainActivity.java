package com.meerash.chess;

import android.content.Context;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.Display;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window window = getWindow();
        if (window != null) {
            WindowCompat.setDecorFitsSystemWindows(window, true);
            window.setStatusBarColor(Color.BLACK);
            window.setNavigationBarColor(Color.BLACK);
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
            if (controller != null) {
                controller.setAppearanceLightStatusBars(false);
                controller.setAppearanceLightNavigationBars(false);
            }
        }

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            webView.addJavascriptInterface(new AndroidNativeBridge(this), "AndroidNativeBridge");
        }
    }

    @Override
    public void onBackPressed() {
        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            webView.evaluateJavascript(
                "(function(){ return window.MeerashNativeBridge && window.MeerashNativeBridge.handleHardwareBackButton ? window.MeerashNativeBridge.handleHardwareBackButton() : false; })()",
                value -> {
                    if (!"true".equals(value)) {
                        runOnUiThread(super::onBackPressed);
                    }
                }
            );
            return;
        }
        super.onBackPressed();
    }

    public static class AndroidNativeBridge {
        private final MainActivity activity;

        public AndroidNativeBridge(MainActivity activity) {
            this.activity = activity;
        }

        @JavascriptInterface
        public int getDisplayRefreshRateHz() {
            try {
                Display display = activity.getWindowManager().getDefaultDisplay();
                if (display != null) {
                    int hz = Math.round(display.getRefreshRate());
                    if (hz >= 115) return 120;
                    if (hz >= 85) return 90;
                    return 60;
                }
            } catch (Exception ignored) {}
            return 60;
        }

        @JavascriptInterface
        public String getThermalStatus() {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                try {
                    PowerManager pm = (PowerManager) activity.getSystemService(Context.POWER_SERVICE);
                    if (pm != null) {
                        int status = pm.getCurrentThermalStatus();
                        if (status >= PowerManager.THERMAL_STATUS_SEVERE) return "critical";
                        if (status >= PowerManager.THERMAL_STATUS_MODERATE) return "serious";
                        if (status >= PowerManager.THERMAL_STATUS_LIGHT) return "fair";
                    }
                } catch (Exception ignored) {}
            }
            return "nominal";
        }

        @JavascriptInterface
        public void triggerHaptic(String style) {
            try {
                Vibrator vibrator = (Vibrator) activity.getSystemService(Context.VIBRATOR_SERVICE);
                if (vibrator != null && vibrator.hasVibrator()) {
                    long durationMs = "heavy".equalsIgnoreCase(style) ? 24L : ("light".equalsIgnoreCase(style) ? 8L : 14L);
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        vibrator.vibrate(VibrationEffect.createOneShot(durationMs, VibrationEffect.DEFAULT_AMPLITUDE));
                    } else {
                        vibrator.vibrate(durationMs);
                    }
                }
            } catch (Exception ignored) {}
        }
    }
}


