'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'

const STORAGE_KEY = 'raha_holiday_popup_2026'
const HIDE_AFTER = new Date('2027-01-07T00:00:00+03:00')
const OPEN_DELAY_MS = 800

function hasSeenPopup () {
	try {
		return sessionStorage.getItem(STORAGE_KEY) === '1'
	} catch {
		return false
	}
}

function markPopupSeen () {
	try {
		sessionStorage.setItem(STORAGE_KEY, '1')
	} catch {
		// Storage can be blocked; the popup still shows.
	}
}

interface SparkleProps {
	className?: string
}

function Sparkle ({ className = '' }: SparkleProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			className={className}
			aria-hidden="true"
		>
			<path
				d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0z"
				fill="currentColor"
			/>
		</svg>
	)
}

export function HolidayPopup () {
	const [isOpen, setIsOpen] = useState(false)
	const closeButtonRef = useRef<HTMLButtonElement>(null)

	useEffect(() => {
		if (new Date() >= HIDE_AFTER) return
		if (hasSeenPopup()) return

		const timerId = window.setTimeout(() => {
			markPopupSeen()
			setIsOpen(true)
		}, OPEN_DELAY_MS)

		return () => {
			window.clearTimeout(timerId)
		}
	}, [])

	useEffect(() => {
		if (!isOpen) return

		closeButtonRef.current?.focus()

		function handleKeyDown (event: KeyboardEvent) {
			if (event.key === 'Escape') {
				setIsOpen(false)
			}
		}

		const previousOverflow = document.body.style.overflow
		document.body.style.overflow = 'hidden'
		window.addEventListener('keydown', handleKeyDown)

		return () => {
			document.body.style.overflow = previousOverflow
			window.removeEventListener('keydown', handleKeyDown)
		}
	}, [isOpen])

	function handleClose () {
		setIsOpen(false)
	}

	if (!isOpen) return null

	return (
		<div className="fixed inset-0 z-[100] flex items-center justify-center overflow-x-hidden overflow-y-auto px-6 py-6 sm:px-8">
			<button
				type="button"
				aria-label="Close holiday message"
				className="absolute inset-0 bg-forest-deep/60 backdrop-blur-sm"
				onClick={handleClose}
			/>
			<div
				role="dialog"
				aria-modal="true"
				aria-labelledby="holiday-title"
				className="relative z-10 my-auto w-full min-w-0 max-w-md overflow-visible rounded-2xl bg-cream shadow-2xl"
			>
				<div className="relative h-28 overflow-hidden rounded-t-2xl bg-forest">
					<div className="absolute -top-10 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-gold/25 blur-2xl" />
					<Sparkle className="absolute top-6 left-8 h-3 w-3 text-gold opacity-60" />
					<Sparkle className="absolute top-16 left-20 h-2 w-2 text-gold opacity-40" />
					<Sparkle className="absolute top-8 right-10 h-2.5 w-2.5 text-gold opacity-50" />
					<Sparkle className="absolute top-[4.5rem] right-24 h-2 w-2 text-gold opacity-40" />
				</div>
				<div
					className="absolute top-28 left-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-cream shadow-[0_4px_14px_rgba(27,48,34,0.16)]"
				>
					<Sparkle className="h-7 w-7 text-gold" />
				</div>
				<button
					ref={closeButtonRef}
					type="button"
					onClick={handleClose}
					aria-label="Close holiday message"
					className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center text-gold-soft transition-colors hover:text-white focus:outline-none focus-visible:text-white"
				>
					<svg
						viewBox="0 0 24 24"
						className="h-5 w-5"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.8"
						strokeLinecap="round"
						aria-hidden="true"
					>
						<path d="M6 6l12 12M18 6L6 18" />
					</svg>
				</button>
				<div className="px-5 pt-12 pb-7 text-center sm:px-8 sm:pb-8">
					<p className="text-xs font-medium tracking-[0.25em] text-muted-foreground uppercase">
						Season’s Greetings
					</p>
					<h2
						id="holiday-title"
						className="font-heading mt-3 text-[1.75rem] leading-tight font-medium tracking-[-0.02em] text-ink sm:text-[2.35rem]"
					>
						Happy Holidays
					</h2>
					<p className="font-heading mt-1 text-xl text-gold italic">
						from Raha Stays
					</p>
					<div className="mx-auto my-5 flex w-24 items-center gap-2">
						<span className="h-px flex-1 bg-[#e6e3db]" />
						<span className="h-1.5 w-1.5 rotate-45 bg-gold" />
						<span className="h-px flex-1 bg-[#e6e3db]" />
					</div>
					<p className="text-[0.9rem] leading-relaxed text-ink/80 sm:text-[0.95rem]">
						Wishing you and your loved ones a warm,
						joyful festive season and a wonderful New
						Year.
					</p>
					<div className="mt-7 flex flex-col items-center gap-3">
						<Link
							href="/stays"
							onClick={handleClose}
							className="inline-flex max-w-full items-center justify-center rounded-full bg-forest px-6 py-3 text-sm font-medium text-gold-soft transition-colors hover:bg-forest-deep sm:px-7"
						>
							Plan Your Holiday Stay
						</Link>
						<button
							type="button"
							onClick={handleClose}
							className="text-sm text-muted-foreground underline-offset-4 hover:underline"
						>
							Continue to site
						</button>
					</div>
				</div>
			</div>
		</div>
	)
}
