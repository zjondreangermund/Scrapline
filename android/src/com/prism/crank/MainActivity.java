package com.prism.crank;

import android.Manifest;
import android.content.pm.PackageManager;
import android.webkit.PermissionRequest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Small Android shell. Game code and art are served by the live CRANK server. */
public final class MainActivity extends Activity {
    private static final String GAME_URL = "https://scrapline-web-production.up.railway.app/";
    private static final String GAME_HOST = "scrapline-web-production.up.railway.app";
    private static final int PICK_FILE = 20;
    private static final int MICROPHONE_PERMISSION = 21;
    private PermissionRequest microphoneRequest;
    private boolean microphonePrompt;
    private boolean foreground;
    private WebView game;
    private FrameLayout root;
    private LinearLayout error;
    private ValueCallback<Uri[]> fileCallback;
    private View fullView;
    private WebChromeClient.CustomViewCallback fullCallback;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(9, 11, 18));
        game = new WebView(this);
        root.addView(game, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        immersive();
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true); // Android's document picker returns content URIs.
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT); // Server revalidates game JS and wall art.
        settings.setUserAgentString(settings.getUserAgentString() + " CRANKAndroid/1.0.2");
        CookieManager.getInstance().setAcceptCookie(true);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (isGameUrl(url) && !url.getPath().endsWith(".apk")) return false;
                openExternal(url);
                return true;
            }
            @Override public void onPageStarted(WebView view, String url, Bitmap icon) {
                cancelMicrophoneRequest();
                if (error != null) error.setVisibility(View.GONE);
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError problem) {
                if (request.isForMainFrame()) showConnectionError();
            }
        });
        game.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> requestMicrophone(request));
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                runOnUiThread(() -> { if (microphoneRequest == request) microphoneRequest = null; });
            }
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                picker.addCategory(Intent.CATEGORY_OPENABLE);
                picker.setType("*/*");
                picker.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try { startActivityForResult(picker, PICK_FILE); }
                catch (ActivityNotFoundException missing) { fileCallback.onReceiveValue(null); fileCallback = null; }
                return true;
            }
            @Override public void onShowCustomView(View view, CustomViewCallback callback) {
                if (fullView != null) { callback.onCustomViewHidden(); return; }
                fullView = view; fullCallback = callback;
                root.addView(view, new FrameLayout.LayoutParams(-1, -1));
                immersive();
            }
            @Override public void onHideCustomView() { hideFullView(); }
        });
        game.setDownloadListener((url, agent, disposition, type, size) -> openExternal(Uri.parse(url)));
        // Always request the live entry point on launch; never package an old game snapshot.
        // Do not reload when returning from the file picker or during an active race.
        game.loadUrl(GAME_URL);
    }

    private boolean isGameUrl(Uri url) {
        return "https".equals(url.getScheme()) && GAME_HOST.equals(url.getHost())
                && (url.getPort() == -1 || url.getPort() == 443);
    }
    private boolean microphoneOriginAllowed(PermissionRequest request) {
        String current = game.getUrl();
        return foreground && !isFinishing() && isGameUrl(request.getOrigin())
                && current != null && isGameUrl(Uri.parse(current));
    }
    private void requestMicrophone(PermissionRequest request) {
        String[] resources = request.getResources();
        if (!microphoneOriginAllowed(request) || resources.length != 1
                || !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resources[0]) || microphonePrompt) {
            request.deny(); return;
        }
        cancelMicrophoneRequest();
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE}); return;
        }
        microphoneRequest = request;
        microphonePrompt = true;
        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MICROPHONE_PERMISSION);
    }
    private void cancelMicrophoneRequest() {
        PermissionRequest pending = microphoneRequest; microphoneRequest = null;
        if (pending != null) pending.deny();
    }
    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code != MICROPHONE_PERMISSION) return;
        microphonePrompt = false;
        PermissionRequest pending = microphoneRequest; microphoneRequest = null;
        if (pending == null) return;
        if (microphoneOriginAllowed(pending) && results.length == 1
                && results[0] == PackageManager.PERMISSION_GRANTED) {
            pending.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        } else pending.deny();
    }
    private void stopRaceVoice() {
        if (game != null) game.evaluateJavascript("window.dispatchEvent(new Event('crank-app-background'));", null);
    }
    private void openExternal(Uri url) {
        String scheme = url.getScheme();
        if (!"https".equals(scheme) && !"http".equals(scheme) && !"mailto".equals(scheme)) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (ActivityNotFoundException ignored) { }
    }
    private void showConnectionError() {
        if (error == null) {
            error = new LinearLayout(this);
            error.setOrientation(LinearLayout.VERTICAL);
            error.setGravity(android.view.Gravity.CENTER);
            error.setPadding(32, 32, 32, 32);
            error.setBackgroundColor(Color.rgb(9, 11, 18));
            TextView text = new TextView(this);
            text.setText("CRANK needs an internet connection.\nYour saved cars and settings stay on this device.");
            text.setTextColor(Color.WHITE); text.setTextSize(20); text.setGravity(17);
            Button retry = new Button(this); retry.setText("RETRY");
            retry.setOnClickListener(v -> { error.setVisibility(View.GONE); game.loadUrl(GAME_URL); });
            error.addView(text); error.addView(retry);
            root.addView(error, new FrameLayout.LayoutParams(-1, -1));
        }
        error.setVisibility(View.VISIBLE);
    }
    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }
    private void hideFullView() {
        if (fullView == null) return;
        root.removeView(fullView); fullView = null;
        fullCallback.onCustomViewHidden(); fullCallback = null; immersive();
    }
    @Override public void onWindowFocusChanged(boolean focused) { super.onWindowFocusChanged(focused); if (focused) immersive(); }
    @Override public void onBackPressed() {
        if (fullView != null) { hideFullView(); return; }
        if (game.canGoBack()) { game.goBack(); return; }
        new AlertDialog.Builder(this).setTitle("Leave CRANK?")
                .setMessage("Any active online race will disconnect.")
                .setPositiveButton("EXIT", (dialog, which) -> finish())
                .setNegativeButton("KEEP PLAYING", null).show();
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PICK_FILE || fileCallback == null) return;
        Uri[] picked = null;
        if (result == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                picked = new Uri[data.getClipData().getItemCount()];
                for (int i = 0; i < picked.length; i++) picked[i] = data.getClipData().getItemAt(i).getUri();
            } else if (data.getData() != null) picked = new Uri[]{data.getData()};
        }
        fileCallback.onReceiveValue(picked); fileCallback = null;
    }
    @Override protected void onStart() { super.onStart(); foreground = true; }
    @Override protected void onPause() {
        // An Android microphone prompt must be allowed to finish the user's tap.
        if (!microphonePrompt) { stopRaceVoice(); game.onPause(); }
        super.onPause();
    }
    @Override protected void onStop() {
        foreground = false; cancelMicrophoneRequest(); stopRaceVoice(); game.onPause(); super.onStop();
    }
    @Override protected void onResume() { super.onResume(); if (game != null) game.onResume(); }
    @Override protected void onDestroy() {
        foreground = false; cancelMicrophoneRequest(); stopRaceVoice();
        if (fileCallback != null) fileCallback.onReceiveValue(null);
        game.destroy(); super.onDestroy();
    }
}
