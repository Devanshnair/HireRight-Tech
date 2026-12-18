interface TranscriptViewerProps {
  transcription: string;
  recordingUrl?: string;
}

interface ParsedTurn {
  speaker: "agent" | "candidate" | "unknown";
  label: string;
  text: string;
}

function parseTranscript(raw: string): ParsedTurn[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line) => {
    const match = line.match(/^(agent|ai|assistant|riya|bot|user|candidate|caller|human)\s*:\s*(.+)$/i);
    if (!match) {
      return { speaker: "unknown", label: "", text: line };
    }
    const rawSpeaker = match[1].toLowerCase();
    const isAgent = ["agent", "ai", "assistant", "riya", "bot"].includes(rawSpeaker);
    return {
      speaker: isAgent ? "agent" : "candidate",
      label: isAgent ? "HireRight AI" : "Candidate",
      text: match[2].trim(),
    };
  });
}

export function TranscriptViewer({ transcription, recordingUrl }: TranscriptViewerProps) {
  const turns = parseTranscript(transcription);

  return (
    <div className="space-y-4">
      {recordingUrl && (
        <div className="rounded-2xl bg-fog p-4">
          <p className="mb-2 text-xs font-medium text-mute">Call Recording</p>
          <audio controls className="w-full" src={recordingUrl}>
            Your browser does not support audio playback.
          </audio>
        </div>
      )}

      <div className="rounded-2xl border border-line bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink">Call Transcript</h3>
          <span className="text-xs text-mute">
            {turns.length > 0 ? `${turns.length} lines` : "Empty"}
          </span>
        </div>

        {turns.length === 0 ? (
          <p className="text-sm text-mute">No transcript captured for this call.</p>
        ) : (
          <ol className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
            {turns.map((turn, idx) => {
              if (turn.speaker === "unknown") {
                return (
                  <li
                    key={idx}
                    className="rounded-xl bg-fog px-3.5 py-2.5 text-sm leading-relaxed text-ink"
                  >
                    {turn.text}
                  </li>
                );
              }

              const isAgent = turn.speaker === "agent";
              return (
                <li
                  key={idx}
                  className={`flex flex-col ${isAgent ? "items-start" : "items-end"}`}
                >
                  <span className="mb-1 text-[11px] font-medium text-mute">
                    {turn.label}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      isAgent
                        ? "rounded-bl-md bg-fog text-ink"
                        : "rounded-br-md bg-ink text-white"
                    }`}
                  >
                    {turn.text}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
