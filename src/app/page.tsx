import { AboutSection } from '@/components/home/about-section'
import { AudienceSection } from '@/components/home/audience-section'
import { ExperienceSection } from '@/components/home/experience-section'
import { Hero } from '@/components/home/hero'
import { HolidayPopup } from '@/components/home/holiday-popup'
import { InvestSection } from '@/components/home/invest-section'
import { LongStaySection } from '@/components/home/long-stay-section'
import { StaysSection } from '@/components/home/stays-section'

export default function Home () {
	return (
		<main>
			<HolidayPopup />
			<Hero />
			<AboutSection />
			<section id="stays" className="bg-cream">
				<StaysSection />
				<ExperienceSection />
			</section>
			<AudienceSection />
			<InvestSection />
			<LongStaySection />
		</main>
	)
}
