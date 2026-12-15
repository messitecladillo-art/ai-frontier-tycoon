import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMsg: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMsg: error?.message || '未知渲染异常',
    };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090d1a] p-4 text-slate-100">
        <div className="pixel-panel-crimson w-full max-w-lg space-y-4 p-6 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-400" />
          <h1 className="text-lg font-black text-white">⚡ 算力节点触发安全熔断保护</h1>
          <p className="text-xs leading-relaxed text-slate-300">
            检测到本地画面或旧版存档出现异常，保护机制已阻止白屏崩溃。你可以尝试无损刷新，或清空旧缓存恢复出厂初始状态。
          </p>
          <div className="rounded bg-black/50 p-2.5 font-mono text-[11px] text-rose-300">
            {this.state.errorMsg}
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pixel-btn-cyan flex items-center gap-1.5 px-4 py-2 text-xs font-black cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>保留存档安全刷新</span>
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  window.localStorage.removeItem('ai-frontier-tycoon-v4-save');
                } catch {
                  // ignore
                }
                window.location.reload();
              }}
              className="pixel-btn-amber flex items-center gap-1.5 px-4 py-2 text-xs font-black cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              <span>清理损坏缓存重启</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
