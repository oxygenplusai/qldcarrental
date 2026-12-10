import { Navbar } from "./navbar"

interface HeaderProps {
  className?: string
}

export function Header({ className }: HeaderProps) {
  return (
    <header className={className}>
      <Navbar />
    </header>
  )
}

