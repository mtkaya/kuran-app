interface BrandMarkProps {
    size?: number;
    className?: string;
    decorative?: boolean;
}

/** The approved, writing-free emblem; never a generated rendition of Quran text. */
export function BrandMark({ size = 48, className = '', decorative = true }: BrandMarkProps) {
    return (
        <img
            src="./logo.svg?brand=modern-20261210"
            width={size}
            height={size}
            className={`brand-mark ${className}`}
            alt={decorative ? '' : 'The Holy Quran: Indexed'}
            aria-hidden={decorative ? true : undefined}
            draggable={false}
        />
    );
}
