package com.guandanmiao.offline;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private WebView game;

    @Override @SuppressLint("SetJavaScriptEnabled")
    public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xff073731);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets safe = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        game = new WebView(this);
        game.setBackgroundColor(0xff073731);
        game.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        WebSettings s = game.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        // This WebView only loads the bundled game. Play its menu music on launch.
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
        });
        frame.addView(game, new FrameLayout.LayoutParams(-1, -1));
        setContentView(frame);
        // A stable origin gives localStorage its own app-private save slot.
        // The document itself is read only from the APK.
        game.loadDataWithBaseURL("https://appassets.androidplatform.net/", readGame(),
            "text/html", "UTF-8", null);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
    }

    private String readGame() {
        try (InputStream in = getAssets().open("game.html");
             ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            for (int n; (n = in.read(buffer)) != -1;) bytes.write(buffer, 0, n);
            return new String(bytes.toByteArray(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new IllegalStateException("Missing game asset", e);
        }
    }

    @Override public void onBackPressed() { handleBack(); }

    private void handleBack() {
        game.evaluateJavascript("window.gameBack && window.gameBack()", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    @Override protected void onPause() {
        if (game != null) {
            game.evaluateJavascript("window.tablePause && window.tablePause(true)", null);
            game.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (game != null) {
            game.onResume();
            game.evaluateJavascript("window.tablePause && window.tablePause(false)", null);
        }
    }

    @Override protected void onDestroy() {
        if (game != null) {
            ((FrameLayout)game.getParent()).removeView(game);
            game.destroy();
            game = null;
        }
        super.onDestroy();
    }
}
