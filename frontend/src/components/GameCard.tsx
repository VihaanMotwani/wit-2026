import Link from 'next/link';
import styles from './GameCard.module.css';

interface GameCardProps {
    title: string;
    description: string;
    href: string;
    image?: string; // Placeholder for now, can be an actual image URL
    color: string; // Accent color for glow
}

export default function GameCard({ title, description, href, color }: GameCardProps) {
    return (
        <Link href={href} className={styles.card} style={{ '--card-accent': color } as React.CSSProperties}>
            <div className={styles.content}>
                <h2 className={styles.title}>{title}</h2>
                <p className={styles.description}>{description}</p>
                <span className={styles.cta}>Play Now</span>
            </div>
        </Link>
    );
}
