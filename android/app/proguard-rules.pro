## Flutter wrapper
-keep class io.flutter.app.** { *; }
-keep class io.flutter.plugin.**  { *; }
-keep class io.flutter.util.**  { *; }
-keep class io.flutter.view.**  { *; }
-keep class io.flutter.**  { *; }
-keep class io.flutter.plugins.**  { *; }
-dontwarn io.flutter.embedding.**
-dontwarn com.google.android.play.core.splitcompat.SplitCompatApplication
-keep class com.leanbitlab.ltvL.ApkUpdateProvider { *; }
-keep class com.leanbitlab.ltvL.ChessActivity { *; }
-keepclassmembers class com.leanbitlab.ltvL.ChessActivity$ChessJsBridge {
    @android.webkit.JavascriptInterface <methods>;
}
