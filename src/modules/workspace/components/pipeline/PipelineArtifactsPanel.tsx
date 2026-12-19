import React from "react";
import { ThumbsUp } from "lucide-react";
import { PipelineArtifact } from "./types";

interface PipelineArtifactsPanelProps {
  artifacts: PipelineArtifact[];
  onVote: (artifactId: string) => void;
}

export const PipelineArtifactsPanel: React.FC<PipelineArtifactsPanelProps> = ({
  artifacts,
  onVote,
}) => {
  return (
    <div className="flex-1 overflow-y-auto px-6 py-6 max-w-4xl mx-auto w-full space-y-4">
      {artifacts.length === 0 ? (
        <div className="text-center py-16 text-sm text-[var(--rs-text-muted)]">
          Chưa có sản phẩm đầu ra nào trong phiên này.
        </div>
      ) : (
        artifacts.map((art) => (
          <div
            key={art.id}
            className="rounded-2xl border border-[var(--rs-border)] bg-[var(--rs-surface)] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[var(--rs-text)]">{art.title}</h3>
                <p className="text-xs text-[var(--rs-text-muted)]">
                  Bởi {art.author_name} · {art.kind}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onVote(art.id)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--rs-hover)] hover:bg-[#FF790F]/20 text-xs text-[var(--rs-text)]"
              >
                <ThumbsUp className="w-3.5 h-3.5 text-[#FF790F]" /> {art.votes}
              </button>
            </div>
            <pre className="text-xs text-[var(--rs-text-secondary)] bg-[var(--rs-canvas)] p-3.5 rounded-xl overflow-x-auto whitespace-pre-wrap">
              {art.content}
            </pre>
          </div>
        ))
      )}
    </div>
  );
};
