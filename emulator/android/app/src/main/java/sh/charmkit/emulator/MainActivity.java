package sh.charmkit.emulator;

import android.animation.ValueAnimator;
import android.app.Activity;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/**
 * Shows a widget the way Muse does on the Charm. charm-kit writes two files into this app's files folder: page.html,
 * the page Muse would build round the widget, and screen.json, the screen's size, the widget box, the outline and the
 * notch, all in CSS px. The app draws black outside the outline and under the notch, puts a WebView in the box, and
 * loads the page again whenever charm-kit writes a new one. A vibration lights the screen's edge, so it shows on a
 * recording.
 */
public class MainActivity extends Activity {
    private WebView web;
    private Mask mask;
    private File page, screen;
    private long pageSeen = -1, screenSeen = -1;
    private final Handler loop = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        File dir = getExternalFilesDir(null);
        page = new File(dir, "page.html");
        screen = new File(dir, "screen.json");

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setUseWideViewPort(false);
        s.setLoadWithOverviewMode(false);
        web.setVerticalScrollBarEnabled(false);
        web.addJavascriptInterface(new Bridge(), "CharmKitEmulator");
        mask = new Mask(this);
        root.addView(web);
        root.addView(mask);
        setContentView(root);
        // The Charm has no status bar or navigation bar: draw under where they were, and keep them hidden.
        getWindow().setDecorFitsSystemWindows(false);
        getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
        WindowInsetsController bars = getWindow().getInsetsController();
        if (bars != null) {
            bars.hide(WindowInsets.Type.systemBars());
            bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        }
        watch();
    }

    /* charm-kit opens the app again after each page it writes: load both files at once, whatever their times say, since
       two pages written within the same second can carry the same time on the device's storage. */
    @Override
    protected void onNewIntent(android.content.Intent intent) {
        super.onNewIntent(intent);
        loop.removeCallbacksAndMessages(null);
        pageSeen = -1;
        screenSeen = -1;
        watch();
    }

    /* Check both files twice a second, so a save on the computer shows on the screen at once. */
    private void watch() {
        try {
            if (screen.exists() && screen.lastModified() != screenSeen) {
                screenSeen = screen.lastModified();
                applyScreen(new JSONObject(read(screen)));
            }
            if (page.exists() && page.lastModified() != pageSeen) {
                pageSeen = page.lastModified();
                web.loadDataWithBaseURL("https://widget.charm-kit.local/", read(page), "text/html", "utf-8", null);
            }
        } catch (Exception e) {
            android.util.Log.w("charm-kit", "could not read the widget", e);
        }
        loop.postDelayed(this::watch, 500);
    }

    private void applyScreen(JSONObject j) throws Exception {
        float dp = getResources().getDisplayMetrics().density;
        JSONObject box = j.getJSONObject("box");
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
            Math.round((float) box.getDouble("width") * dp), Math.round((float) box.getDouble("height") * dp));
        lp.leftMargin = Math.round((float) box.getDouble("x") * dp);
        lp.topMargin = Math.round((float) box.getDouble("y") * dp);
        web.setLayoutParams(lp);
        mask.set(points(j.getJSONArray("outline"), dp), points(j.getJSONArray("notch"), dp));
    }

    private static Path points(JSONArray a, float dp) throws Exception {
        Path p = new Path();
        for (int i = 0; i < a.length(); i++) {
            JSONArray pt = a.getJSONArray(i);
            float x = (float) pt.getDouble(0) * dp, y = (float) pt.getDouble(1) * dp;
            if (i == 0) p.moveTo(x, y); else p.lineTo(x, y);
        }
        p.close();
        return p;
    }

    private static String read(File f) throws Exception {
        return new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8);
    }

    /* What the page tells the app: each vibration, and for charm-kit shot and flow, what it read once the widget settled,
       which the app writes to report.json for charm-kit to read back. */
    private class Bridge {
        @JavascriptInterface
        public void report(String json) {
            try {
                File tmp = new File(page.getParentFile(), "report.json.tmp");
                Files.write(tmp.toPath(), json.getBytes(StandardCharsets.UTF_8));
                tmp.renameTo(new File(page.getParentFile(), "report.json"));
            } catch (Exception e) {
                android.util.Log.w("charm-kit", "could not write the report", e);
            }
        }


        /* The page passes each vibration here as an on/off list in ms. */
        @JavascriptInterface
        public void vibrate(String json) {
            try {
                JSONArray a = new JSONArray(json);
                long at = 0;
                for (int i = 0; i < a.length(); i++) {
                    long ms = a.getLong(i);
                    if (i % 2 == 0 && ms > 0) {
                        final long len = ms;
                        loop.postDelayed(() -> mask.pulse(len), at);
                    }
                    at += ms;
                }
            } catch (Exception e) {
                android.util.Log.w("charm-kit", "could not read a vibration", e);
            }
        }
    }

    /* Black outside the screen's outline and under the notch, and a glow along the edge while a vibration plays. */
    private static class Mask extends View {
        private Path outline, notch;
        private final Paint black = new Paint(Paint.ANTI_ALIAS_FLAG), glow = new Paint(Paint.ANTI_ALIAS_FLAG);
        private float strength = 0;
        private ValueAnimator fade;

        Mask(Context c) {
            super(c);
            black.setColor(Color.BLACK);
            glow.setStyle(Paint.Style.STROKE);
            glow.setColor(Color.WHITE);
        }

        void set(Path outline, Path notch) {
            this.outline = outline;
            this.notch = notch;
            invalidate();
        }

        void pulse(long ms) {
            if (fade != null) fade.cancel();
            fade = ValueAnimator.ofFloat(1f, 0f);
            fade.setDuration(Math.max(120, ms));
            fade.addUpdateListener(a -> { strength = (float) a.getAnimatedValue(); invalidate(); });
            fade.start();
        }

        @Override
        protected void onDraw(Canvas c) {
            if (outline == null) return;
            Path outside = new Path();
            outside.addRect(0, 0, getWidth(), getHeight(), Path.Direction.CW);
            outside.op(outline, Path.Op.DIFFERENCE);
            c.drawPath(outside, black);
            c.drawPath(notch, black);
            if (strength > 0) {
                glow.setAlpha(Math.round(200 * strength));
                glow.setStrokeWidth(6 * getResources().getDisplayMetrics().density * strength);
                c.drawPath(outline, glow);
            }
        }
    }
}
