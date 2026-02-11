import GameCard from '@/components/GameCard';
import styles from './page.module.css';

export default function Home() {
  return (
    <main className={styles.main}>
      <section className={styles.hero}>
        <h1 className="hero-text">
          GAMES <br />
          <span style={{ color: 'var(--primary)' }}>HUB</span>
        </h1>
        <p className={styles.heroSubtitle}>
          Accessible gaming for everyone. <br />
          Choose your game to start.
        </p>
      </section>

      <section className={styles.grid}>
        <GameCard
          title="Ludo Royale"
          description="Classic Ludo with accessible features for Blind, Deaf, and Motor impaired players."
          href="/ludo"
          color="#5c62fa" // Primary Purple/Blue
        />
        <GameCard
          title="Social Hub"
          description="Find friends, chat, and invite them to play games together. Voice-powered for blind users."
          href="/social"
          color="#00d2ff" // Cyan
        />
      </section>
    </main>
  );
}
