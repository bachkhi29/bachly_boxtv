package com.leanbitlab.ltvL;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Full-screen offline Android TV WebView host for K-Pop Chess.
 * - Zero external Gradle dependencies (serves assets/chess/* over https://kpopchess.local/)
 * - Native D-Pad + 2.0s Long-Press OK + Back key bridge into JS
 * - Native Android 13 USB Right-Click mouse interceptor (draws arrows instead of triggering Back)
 */
public class ChessActivity extends Activity {
    private static final String TAG = "ChessActivity";
    private static final String VIRTUAL_HOST = "kpopchess.local";
    private static final String START_URL = "https://" + VIRTUAL_HOST + "/index.html";

    private WebView webView;
    private boolean rightMouseHeld = false;
    private long lastRightMouseReleaseMs = 0L;

    @SuppressLint({"SetJavaScriptEnabled", "ClickableViewAccessibility"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setBackgroundDrawableResource(android.R.color.black);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#1f1e1b"));
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setVerticalScrollBarEnabled(false);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.addJavascriptInterface(new ChessJsBridge(), "AndroidChess");
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new OfflineChessClient(getAssets()));

        // Intercept USB mouse Right-Click so Android 13 doesn't convert it to KEYCODE_BACK
        webView.setOnGenericMotionListener((v, event) -> handleMouseRightButton(event));
        webView.setOnTouchListener((v, event) -> handleMouseRightButton(event));

        setContentView(webView);
        applyImmersiveMode();
        webView.requestFocus();
        webView.loadUrl(START_URL);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveMode();
        }
    }

    @SuppressWarnings("deprecation")
    private void applyImmersiveMode() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
        );
    }

    private boolean handleMouseRightButton(MotionEvent event) {
        if (event == null || webView == null) return false;
        boolean isMouse = (event.getSource() & InputDevice.SOURCE_MOUSE) == InputDevice.SOURCE_MOUSE;
        if (!isMouse) return false;

        int action = event.getActionMasked();
        boolean isSecondaryBtn = (event.getButtonState() & MotionEvent.BUTTON_SECONDARY) != 0;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            if (event.getActionButton() == MotionEvent.BUTTON_SECONDARY) {
                isSecondaryBtn = true;
            }
        }

        float density = getResources().getDisplayMetrics().density;
        if (density <= 0f) density = 1f;
        float cssX = event.getX() / density;
        float cssY = event.getY() / density;

        if ((action == MotionEvent.ACTION_DOWN || action == MotionEvent.ACTION_BUTTON_PRESS) && isSecondaryBtn) {
            if (!rightMouseHeld) {
                rightMouseHeld = true;
                evalJs(String.format(Locale.US,
                        "window.__tvRightMouseDown && window.__tvRightMouseDown(%.2f, %.2f);", cssX, cssY));
            }
            return true;
        }

        if (rightMouseHeld && (action == MotionEvent.ACTION_UP
                || action == MotionEvent.ACTION_BUTTON_RELEASE
                || action == MotionEvent.ACTION_CANCEL
                || ((event.getButtonState() & MotionEvent.BUTTON_SECONDARY) == 0 && action == MotionEvent.ACTION_MOVE))) {
            rightMouseHeld = false;
            lastRightMouseReleaseMs = SystemClock.uptimeMillis();
            evalJs(String.format(Locale.US,
                    "window.__tvRightMouseUp && window.__tvRightMouseUp(%.2f, %.2f);", cssX, cssY));
            return true;
        }

        return rightMouseHeld;
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event == null) return super.dispatchKeyEvent(event);

        int code = event.getKeyCode();
        String mapped = mapRemoteKey(code);
        if (mapped != null) {
            // Suppress synthetic KEYCODE_BACK synthesized by Android 13 after mouse right-click
            if ("back".equals(mapped) && (SystemClock.uptimeMillis() - lastRightMouseReleaseMs) < 120L) {
                return true;
            }

            int action = event.getAction();
            if (action == KeyEvent.ACTION_DOWN) {
                boolean isRepeat = event.getRepeatCount() > 0;
                evalJs("window.__tvKeyDown && window.__tvKeyDown('" + mapped + "', " + (isRepeat ? "true" : "false") + ");");
                return true;
            } else if (action == KeyEvent.ACTION_UP) {
                evalJs("window.__tvKeyUp && window.__tvKeyUp('" + mapped + "');");
                return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }

    private String mapRemoteKey(int keyCode) {
        switch (keyCode) {
            case KeyEvent.KEYCODE_DPAD_UP:
                return "up";
            case KeyEvent.KEYCODE_DPAD_DOWN:
                return "down";
            case KeyEvent.KEYCODE_DPAD_LEFT:
                return "left";
            case KeyEvent.KEYCODE_DPAD_RIGHT:
                return "right";
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_NUMPAD_ENTER:
                return "ok";
            case KeyEvent.KEYCODE_BACK:
            case KeyEvent.KEYCODE_ESCAPE:
                return "back";
            default:
                return null;
        }
    }

    private void evalJs(String script) {
        if (webView == null) return;
        webView.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript(script, null);
            }
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.loadUrl("about:blank");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    public class ChessJsBridge {
        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(ChessActivity.this::finish);
        }
    }

    /**
     * Serves local assets/chess/* over virtual HTTPS origin so Web Workers, WASM,
     * localStorage, and Web Audio run 100% offline with zero external library dependencies.
     */
    private static class OfflineChessClient extends WebViewClient {
        private final AssetManager assets;

        OfflineChessClient(AssetManager assets) {
            this.assets = assets;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri == null || !VIRTUAL_HOST.equalsIgnoreCase(uri.getHost())) {
                return new WebResourceResponse(
                        "text/plain", "UTF-8", 403, "Forbidden",
                        null, new ByteArrayInputStream(new byte[0]));
            }

            String path = uri.getPath();
            if (path == null || path.isEmpty() || "/".equals(path)) {
                path = "index.html";
            } else if (path.startsWith("/")) {
                path = path.substring(1);
            }
            // Prevent path traversal
            if (path.contains("..")) {
                return notFound();
            }

            try {
                InputStream is = assets.open("chess/" + path);
                String mime = guessMime(path);
                String encoding = isBinaryMime(mime) ? null : "UTF-8";
                Map<String, String> headers = new HashMap<>();
                headers.put("Access-Control-Allow-Origin", "https://" + VIRTUAL_HOST);
                headers.put("Cache-Control", "no-cache");
                return new WebResourceResponse(mime, encoding, 200, "OK", headers, is);
            } catch (IOException e) {
                Log.w(TAG, "Asset not found: chess/" + path);
                return notFound();
            }
        }

        private WebResourceResponse notFound() {
            return new WebResourceResponse(
                    "text/plain", "UTF-8", 404, "Not Found",
                    null, new ByteArrayInputStream(new byte[0]));
        }

        private static String guessMime(String path) {
            String p = path.toLowerCase(Locale.US);
            if (p.endsWith(".html")) return "text/html";
            if (p.endsWith(".css")) return "text/css";
            if (p.endsWith(".js")) return "application/javascript";
            if (p.endsWith(".wasm")) return "application/wasm";
            if (p.endsWith(".webp")) return "image/webp";
            if (p.endsWith(".png")) return "image/png";
            if (p.endsWith(".svg")) return "image/svg+xml";
            if (p.endsWith(".json")) return "application/json";
            return "application/octet-stream";
        }

        private static boolean isBinaryMime(String mime) {
            return "application/wasm".equals(mime)
                    || "image/webp".equals(mime)
                    || "image/png".equals(mime)
                    || "application/octet-stream".equals(mime);
        }
    }
}
