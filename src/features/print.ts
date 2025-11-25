import * as vscode from 'vscode';
import * as path from 'path';
import { IMG_TAG_REGEX, resolveImageFullPath } from './imageDimensions';

export async function handlePrintImage(): Promise<void> {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showWarningMessage('请先打开一个 Vue 文件');
        return;
    }

    const document = editor.document;
    const position = editor.selection.active;
    const line = document.lineAt(position.line).text;
    
    // 复用 imageDimensions.ts 中的正则
    const match = line.match(IMG_TAG_REGEX);
    if (!match) {
        vscode.window.showInformationMessage('当前行未找到支持的图片标签 (a-img 或 fac-img)');
        return;
    }

    const srcAttribute = match[3];

    try {
        const fullPath = await resolveImageFullPath(srcAttribute, document.uri);
        const dirPath = path.dirname(fullPath);
        
        // 创建 Webview Panel
        const panel = vscode.window.createWebviewPanel(
            'imagePrinter',
            '打印图片',
            vscode.ViewColumn.One,
            {
                enableScripts: true,
                localResourceRoots: [vscode.Uri.file(dirPath)]
            }
        );

        // 获取图片的 Webview URI
        const imageUri = panel.webview.asWebviewUri(vscode.Uri.file(fullPath));

        panel.webview.html = getWebviewContent(imageUri);
    } catch (error) {
        if (error instanceof Error) {
            vscode.window.showErrorMessage(`无法打开图片: ${error.message}`);
        }
    }
}

function getWebviewContent(imageUri: vscode.Uri): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>打印预览</title>
    <style>
        body {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            background-color: #f0f0f0; /* 给背景一个浅灰色，以便看清图片边界 */
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        }
        .container {
            background: white;
            padding: 20px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            border-radius: 8px;
            text-align: center;
            max-width: 90%;
        }
        img {
            max-width: 100%;
            max-height: 70vh;
            display: block;
            margin: 0 auto;
        }
        .controls {
            margin-top: 20px;
            padding-top: 20px;
            border-top: 1px solid #eee;
        }
        button {
            padding: 10px 24px;
            font-size: 16px;
            font-weight: 500;
            cursor: pointer;
            background-color: #007acc;
            color: white;
            border: none;
            border-radius: 4px;
            transition: background-color 0.2s;
        }
        button:hover {
            background-color: #005999;
        }
        @media print {
            body {
                background-color: white;
                height: auto;
                display: block;
            }
            .container {
                box-shadow: none;
                padding: 0;
                max-width: none;
                width: 100%;
            }
            .controls {
                display: none;
            }
            img {
                max-width: 100%;
                max-height: 100%;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <img src="${imageUri}" alt="Image to print">
        <div class="controls">
            <button onclick="window.print()">打印图片</button>
            <p style="margin-top: 10px; color: #666; font-size: 12px;">点击按钮调用系统打印功能</p>
        </div>
    </div>
</body>
</html>`;
}
