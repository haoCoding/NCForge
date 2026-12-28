use crate::app_error::AppError;
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

/// 系统多选框返回真实路径，避免把 ZIP 内容读进 WebView。提交时仍由 read_rows 校验。
#[tauri::command]
pub async fn release_pick_zips(
    app: tauri::AppHandle,
    directory: Option<String>,
) -> Result<Vec<String>, AppError> {
    tauri::async_runtime::spawn_blocking(move || {
        let owner = app.get_webview_window("main");
        let mut dialog = app
            .dialog()
            .file()
            .set_title("选择补丁包")
            .add_filter("补丁包", &["zip"]);
        if let Some(parent) = &owner {
            dialog = dialog.set_parent(parent);
        }
        if let Some(dir) = directory.filter(|d| std::path::Path::new(d).is_dir()) {
            dialog = dialog.set_directory(dir);
        }
        dialog
            .blocking_pick_files()
            .unwrap_or_default()
            .into_iter()
            .map(|p| p.simplified().to_string())
            .collect()
    })
    .await
    .map_err(|e| AppError::internal("release.pickZips", format!("选择补丁包失败：{e}")))
}
