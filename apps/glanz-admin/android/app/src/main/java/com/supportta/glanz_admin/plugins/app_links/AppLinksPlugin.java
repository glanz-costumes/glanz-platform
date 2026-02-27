package com.supportta.glanz_admin.plugins.app_links;

import android.content.Context;
import androidx.annotation.NonNull;
import io.flutter.embedding.engine.plugins.FlutterPlugin;
import io.flutter.embedding.engine.plugins.activity.ActivityAware;
import io.flutter.embedding.engine.plugins.activity.ActivityPluginBinding;
import io.flutter.plugin.common.EventChannel;
import io.flutter.plugin.common.MethodCall;
import io.flutter.plugin.common.MethodChannel;

/**
 * AppLinks plugin implementation that registers both MethodChannel and
 * EventChannel.
 * The EventChannel must be registered to avoid MissingPluginException when
 * Supabase
 * (or other packages) listen for OAuth deep links.
 */
public class AppLinksPlugin implements FlutterPlugin, MethodChannel.MethodCallHandler, ActivityAware {

    private static final String METHOD_CHANNEL = "com.llfbandit.app_links/messages";
    private static final String EVENT_CHANNEL = "com.llfbandit.app_links/events";

    private MethodChannel methodChannel;
    private EventChannel eventChannel;
    private Context context;
    private ActivityPluginBinding activityBinding;

    @Override
    public void onAttachedToEngine(@NonNull FlutterPluginBinding binding) {
        context = binding.getApplicationContext();

        methodChannel = new MethodChannel(binding.getBinaryMessenger(), METHOD_CHANNEL);
        methodChannel.setMethodCallHandler(this);

        eventChannel = new EventChannel(binding.getBinaryMessenger(), EVENT_CHANNEL);
        eventChannel.setStreamHandler(new EventChannel.StreamHandler() {
            @Override
            public void onListen(Object arguments, EventChannel.EventSink events) {
                // No-op: we don't handle deep links, but the channel must be registered
                // so Dart's receiveBroadcastStream() doesn't throw MissingPluginException.
            }

            @Override
            public void onCancel(Object arguments) {
            }
        });
    }

    @Override
    public void onDetachedFromEngine(@NonNull FlutterPluginBinding binding) {
        methodChannel.setMethodCallHandler(null);
        methodChannel = null;
        eventChannel = null;
        context = null;
    }

    @Override
    public void onMethodCall(@NonNull MethodCall call, @NonNull MethodChannel.Result result) {
        switch (call.method) {
            case "getInitialLink":
            case "getLatestLink":
                String link = activityBinding != null && activityBinding.getActivity() != null
                        && activityBinding.getActivity().getIntent() != null
                        && activityBinding.getActivity().getIntent().getData() != null
                                ? activityBinding.getActivity().getIntent().getData().toString()
                                : null;
                result.success(link);
                break;
            default:
                result.notImplemented();
        }
    }

    @Override
    public void onAttachedToActivity(@NonNull ActivityPluginBinding binding) {
        activityBinding = binding;
    }

    @Override
    public void onDetachedFromActivityForConfigChanges() {
        activityBinding = null;
    }

    @Override
    public void onReattachedToActivityForConfigChanges(@NonNull ActivityPluginBinding binding) {
        activityBinding = binding;
    }

    @Override
    public void onDetachedFromActivity() {
        activityBinding = null;
    }
}
