package com.leanbitlab.ltvL;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;

/**
 * Lightweight zero-dependency ContentProvider that serves downloaded update APKs
 * from the app's private cache/updates directory to Android's PackageInstaller.
 */
public class ApkUpdateProvider extends ContentProvider {

    public static Uri getUriForFile(Context context, File file) {
        return new Uri.Builder()
                .scheme("content")
                .authority(context.getPackageName() + ".update_provider")
                .appendPath(file.getName())
                .build();
    }

    private File resolveApkFile(Uri uri) throws FileNotFoundException {
        Context context = getContext();
        if (context == null || uri == null) {
            throw new FileNotFoundException("Invalid context or URI");
        }
        String fileName = uri.getLastPathSegment();
        if (fileName == null || fileName.isEmpty() || fileName.contains("/") || fileName.contains("..")) {
            throw new FileNotFoundException("Invalid APK filename");
        }

        File updatesDir = new File(context.getCacheDir(), "updates");
        File candidate = new File(updatesDir, fileName);
        try {
            String dirCanonical = updatesDir.getCanonicalPath();
            String fileCanonical = candidate.getCanonicalPath();
            if (!fileCanonical.startsWith(dirCanonical)) {
                throw new FileNotFoundException("Path traversal blocked");
            }
        } catch (IOException e) {
            throw new FileNotFoundException("Failed to resolve APK path");
        }

        if (!candidate.exists() || !candidate.isFile()) {
            throw new FileNotFoundException("APK file does not exist");
        }
        return candidate;
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public String getType(Uri uri) {
        return "application/vnd.android.package-archive";
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        File file;
        try {
            file = resolveApkFile(uri);
        } catch (FileNotFoundException e) {
            return null;
        }

        String[] cols = projection != null
                ? projection
                : new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        String[] finalCols = new String[cols.length];
        Object[] values = new Object[cols.length];
        int i = 0;
        for (String col : cols) {
            if (OpenableColumns.DISPLAY_NAME.equals(col)) {
                finalCols[i] = OpenableColumns.DISPLAY_NAME;
                values[i++] = file.getName();
            } else if (OpenableColumns.SIZE.equals(col)) {
                finalCols[i] = OpenableColumns.SIZE;
                values[i++] = file.length();
            }
        }

        String[] trimmedCols = new String[i];
        Object[] trimmedVals = new Object[i];
        System.arraycopy(finalCols, 0, trimmedCols, 0, i);
        System.arraycopy(values, 0, trimmedVals, 0, i);

        MatrixCursor cursor = new MatrixCursor(trimmedCols, 1);
        cursor.addRow(trimmedVals);
        return cursor;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        File file = resolveApkFile(uri);
        return ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        throw new UnsupportedOperationException("Read-only provider");
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        return 0;
    }
}
