import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight, Menu, X } from "lucide-react"
import { PROFILE } from "@/shared/profile"
import { cn } from "@/lib/utils"
import { publicUrl } from "@/lib/publicUrl"

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const closeMobile = () => setMobileOpen(false)

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full transition-colors",
        scrolled
          ? "border-b border-surface-800/60 bg-surface-950/85 backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      )}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.2em] text-surface-100 transition-colors hover:text-glow"
          onClick={closeMobile}
        >
          <img
            src={publicUrl("/profile.png")}
            alt="Daniel A. Rodrigues"
            width={28}
            height={28}
            className="h-7 w-7 rounded-full object-cover"
          />
          Daniel A. Rodrigues
        </Link>

        <ul className="hidden items-center gap-6 md:flex">
          <li>
            <Link to="/" className="inline-flex h-11 items-center text-sm text-surface-400 transition-colors hover:text-surface-100">
              Experience
            </Link>
          </li>
          <li>
            <ResumeLink />
          </li>
        </ul>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-surface-300 hover:text-surface-100 md:hidden"
          onClick={() => setMobileOpen((open) => !open)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {mobileOpen && (
        <div className="border-t border-surface-800/60 bg-surface-950/95 px-4 py-4 backdrop-blur-md md:hidden">
          <ul className="flex flex-col">
            <li>
              <Link
                to="/"
                onClick={closeMobile}
                className="flex min-h-11 items-center px-1 text-base text-surface-400 hover:text-surface-100"
              >
                Experience
              </Link>
            </li>
            <li>
              <ResumeLink mobile onClick={closeMobile} />
            </li>
          </ul>
        </div>
      )}
    </header>
  )
}

function ResumeLink({ mobile = false, onClick }: { mobile?: boolean; onClick?: () => void }) {
  return (
    <a
      href={publicUrl(PROFILE.socials.resume)}
      download={PROFILE.socials.resumeDownloadName}
      onClick={onClick}
      className={
        mobile
          ? "flex min-h-11 items-center gap-1.5 px-1 text-base text-surface-400 hover:text-surface-100"
          : "inline-flex h-11 items-center gap-1 text-sm text-surface-400 transition-colors hover:text-surface-100"
      }
    >
      Resume
      <ArrowUpRight className={mobile ? "h-4 w-4" : "h-3.5 w-3.5"} aria-hidden />
    </a>
  )
}
