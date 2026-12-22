import { parseMinecraftFormattedText } from '../../shared/bedrockDetector';

interface MinecraftTextProps {
  text: string;
  className?: string;
}

export function MinecraftText({ text, className = '' }: MinecraftTextProps) {
  const segments = parseMinecraftFormattedText(text);
  if (segments.length === 0) return null;

  return (
    <span className={className}>
      {segments.map((segment, index) => {
        const classes: string[] = [];
        if (segment.bold) classes.push('font-bold');
        if (segment.italic) classes.push('italic');
        if (segment.underline && segment.strikethrough) {
          classes.push('underline line-through');
        } else if (segment.underline) {
          classes.push('underline');
        } else if (segment.strikethrough) {
          classes.push('line-through');
        }
        return (
          <span
            key={index}
            className={classes.length > 0 ? classes.join(' ') : undefined}
            style={segment.color ? { color: segment.color } : undefined}
          >
            {segment.text}
          </span>
        );
      })}
    </span>
  );
}
