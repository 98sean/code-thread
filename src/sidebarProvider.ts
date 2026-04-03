import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { ThreadStore } from './threadStore';
import { CommentController } from './commentController';

export class SidebarProvider implements vscode.WebviewViewProvider {
  private view?: vscode.WebviewView;

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly store: ThreadStore,
    private readonly commentCtrl: CommentController,
    private readonly getAuthor: () => string,
  ) {}

  resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken,
  ) {
    this.view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this.extensionUri],
    };

    webviewView.webview.html = this.getHtml();

    webviewView.webview.onDidReceiveMessage(msg => {
      switch (msg.type) {
        case 'newThread':
          this.commentCtrl.createFromSelection(this.getAuthor());
          break;

        case 'refresh':
          this.refresh();
          break;

        case 'jumpTo': {
          const thread = this.store.get(msg.threadId);
          if (!thread) break;
          const uri = vscode.Uri.parse(thread.uri);
          const range = new vscode.Range(
            thread.range.startLine,
            thread.range.startChar,
            thread.range.endLine,
            thread.range.endChar,
          );
          vscode.window.showTextDocument(uri, {
            selection: range,
            preserveFocus: false,
          });
          break;
        }

        case 'reply':
          this.commentCtrl.replyToThread(msg.threadId, msg.body, this.getAuthor());
          this.refresh();
          break;

        case 'resolve':
          this.commentCtrl.resolveThread(msg.threadId);
          this.refresh();
          break;

        case 'delete':
          this.commentCtrl.deleteThread(msg.threadId);
          this.refresh();
          break;
      }
    });

    // Push current data on first load
    this.refresh();
  }

  refresh() {
    this.view?.webview.postMessage({
      type: 'update',
      threads: this.store.getAll(),
    });
  }

  private getHtml(): string {
    const htmlPath = path.join(this.extensionUri.fsPath, 'media', 'sidebar.html');
    return fs.readFileSync(htmlPath, 'utf8');
  }
}
