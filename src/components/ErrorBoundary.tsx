import React from 'react';
import { AlertTriangle, ArrowLeft, RotateCcw, Trash2 } from 'lucide-react';
import { removeGameRecord } from '@/engine/game/communicationStorage';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  scope?: 'app' | 'panel';
  title?: string;
  onRecover?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMsg: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMsg: error?.message || '未知渲染异常',
    };
  }

  private handleResetPanel = () => {
    this.setState({ hasError: false, errorMsg: '' });
    this.props.onRecover?.();
  };

  private handleFactoryReset = async () => {
    try {
      await removeGameRecord('ai-frontier-tycoon-v4-save');
      if (typeof indexedDB !== 'undefined') {
        indexedDB.deleteDatabase('star-island-media');
      }
    } catch {
      try {
        window.localStorage.removeItem('ai-frontier-tycoon-v4-save');
      } catch {
        // ignore
      }
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.scope === 'panel') {
      return (
        <div className="flex min-h-[50vh] items-center justify-center p-4 text-slate-100">
          <div className="pixel-panel-crimson w-full max-w-md space-y-3 p-5 text-center">
            <AlertTriangle className="mx-auto h-8 w-8 text-amber-400" />
            <h2 className="text-base font-black text-white">
              {this.props.title ?? '子模块触发局部熔断保护'}
            </h2>
            <p className="text-xs leading-relaxed text-slate-300">
              该子界面出现异常已被安全隔离，你的主世界进度与存档丝毫未受影响。
            </p>
            <div className="rounded bg-black/50 p-2 font-mono text-[11px] text-rose-300">
              {this.state.errorMsg}
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={this.handleResetPanel}
                className="pixel-btn-cyan flex items-center gap-1.5 px-3.5 py-2 text-xs font-black cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>返回像素小镇</span>
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, errorMsg: '' })}
                className="pixel-btn flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-200 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>重试打开</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090d1a] p-4 text-slate-100">
        <div className="pixel-panel-crimson w-full max-w-lg space-y-4 p-6 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-amber-400" />
          <h1 className="text-lg font-black text-white">⚡ 算力节点触发安全熔断保护</h1>
          <p className="text-xs leading-relaxed text-slate-300">
            检测到本地画面或旧版存档出现异常，保护机制已阻止白屏崩溃。你可以尝试无损刷新，或清空损坏缓存与媒体槽恢复出厂初始状态。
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
              onClick={() => void this.handleFactoryReset()}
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
