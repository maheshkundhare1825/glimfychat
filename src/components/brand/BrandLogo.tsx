interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  tagline?: string;
}

export function BrandLogo({ size = 'md', showTagline = false, tagline }: BrandLogoProps) {
  const iconBox =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/icons/glimfychat-mark.svg"
        alt="GlimfyChat logo"
        className={`${iconBox} rounded-xl shadow-glow shrink-0`}
      />
      <div className="leading-tight">
        <div className={`${textSize} font-extrabold tracking-tight text-white`}>
          Glimfy<span className="text-brand-400">Chat</span>
        </div>
        {showTagline && tagline && (
          <p className="text-xs font-medium text-slate-300">{tagline}</p>
        )}
      </div>
    </div>
  );
}
