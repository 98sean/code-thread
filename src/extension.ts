import * as vscode from 'vscode';
import { ThreadStore } from './threadStore';
import { CommentController } from './commentController';
import { SidebarProvider } from './sidebarProvider';

export function activate(context: vscode.ExtensionContext) {
  console.log('Code Threads extension activated');
  const store = new ThreadStore(context.workspaceState);

  // Author: use git user name or VS Code setting, fallback to OS username
  const getAuthor = (): string => {
    const configured = vscode.workspace.getConfiguration('codeThreads').get<string>('author');
    if (configured) return configured;
    return process.env.USERNAME || process.env.USER || 'Anonymous';
  };

  const commentCtrl = new CommentController(
    store,
    (_thread) => sidebar.refresh(),
    () => sidebar.refresh(),
  );

  const sidebar = new SidebarProvider(
    context.extensionUri,
    store,
    commentCtrl,
    getAuthor,
  );

  // Register sidebar view
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('codeThreads.sidebar', sidebar),
  );

  // Restore threads from storage for any already-open editors
  for (const editor of vscode.window.visibleTextEditors) {
    commentCtrl.restoreForUri(editor.document.uri);
  }

  // Restore threads when a file opens
  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(doc => {
      commentCtrl.restoreForUri(doc.uri);
    }),
  );

  // Command: new thread from selection
  context.subscriptions.push(
    vscode.commands.registerCommand('codeThreads.newThread', () => {
      commentCtrl.createFromSelection(getAuthor());
    }),
  );

  // Command: open sidebar
  context.subscriptions.push(
    vscode.commands.registerCommand('codeThreads.openSidebar', () => {
      vscode.commands.executeCommand('codeThreads.sidebar.focus');
    }),
  );

  context.subscriptions.push(commentCtrl);
}

export function deactivate() {}
