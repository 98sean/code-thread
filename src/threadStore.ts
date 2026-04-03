import * as vscode from 'vscode';
import { Thread, Answer } from './types';
import { randomUUID } from 'crypto';

const STORAGE_KEY = 'codeThreads.threads';

export class ThreadStore {
  private threads: Thread[] = [];

  constructor(private readonly workspaceState: vscode.Memento) {
    this.threads = workspaceState.get<Thread[]>(STORAGE_KEY, []);
  }

  getAll(): Thread[] {
    return this.threads;
  }

  getByUri(uri: string): Thread[] {
    return this.threads.filter(t => t.uri === uri);
  }

  get(id: string): Thread | undefined {
    return this.threads.find(t => t.id === id);
  }

  add(thread: Omit<Thread, 'id' | 'answers' | 'createdAt' | 'resolved'>): Thread {
    const newThread: Thread = {
      ...thread,
      id: randomUUID(),
      answers: [],
      createdAt: Date.now(),
      resolved: false,
    };
    this.threads.push(newThread);
    this.persist();
    return newThread;
  }

  addAnswer(threadId: string, body: string, author: string): Answer | undefined {
    const thread = this.get(threadId);
    if (!thread) return undefined;

    const answer: Answer = {
      id: randomUUID(),
      body,
      author,
      createdAt: Date.now(),
    };
    thread.answers.push(answer);
    this.persist();
    return answer;
  }

  resolve(threadId: string) {
    const thread = this.get(threadId);
    if (thread) {
      thread.resolved = true;
      this.persist();
    }
  }

  delete(threadId: string) {
    this.threads = this.threads.filter(t => t.id !== threadId);
    this.persist();
  }

  private persist() {
    this.workspaceState.update(STORAGE_KEY, this.threads);
  }
}
