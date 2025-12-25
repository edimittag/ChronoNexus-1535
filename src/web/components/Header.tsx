import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useGame } from '../lib/store';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Menu, X, LogOut, User, Shield, Home, Users, MessageCircle } from 'lucide-react';

interface HeaderProps {
  onCharacterSelect: () => void;
  onAdminClick: () => void;
}

export default function Header({ onCharacterSelect, onAdminClick }: HeaderProps) {
  const [location] = useLocation();
  const { user, character, logout } = useGame();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '/', label: 'Dashboard', icon: Home },
    { href: '/characters', label: 'Characters', icon: Users },
    { href: '/social', label: 'Social', icon: MessageCircle },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 max-w-7xl">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <span className="text-xl font-bold text-primary text-glow-cyan">CHRONO</span>
              <span className="text-xl font-bold text-[#ff00ff]">NEXUS</span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map(link => (
              <Link key={link.href} href={link.href}>
                <span className={`flex items-center gap-2 text-sm transition-colors cursor-pointer ${
                  location === link.href ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                }`}>
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </span>
              </Link>
            ))}
          </nav>

          {/* User Section */}
          <div className="flex items-center gap-4">
            {character && (
              <button
                onClick={onCharacterSelect}
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded border border-border hover:border-primary transition-colors"
              >
                <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold">
                  {character.name[0].toUpperCase()}
                </div>
                <span className="text-sm">{character.name}</span>
              </button>
            )}

            {user?.isAdmin && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onAdminClick}
                className="text-[#ff00ff]"
                title="Admin Panel"
              >
                <Shield className="w-5 h-5" />
              </Button>
            )}

            {!user?.isAdmin && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onAdminClick}
                className="text-muted-foreground hover:text-[#ff00ff]"
                title="Admin Login"
              >
                <Shield className="w-5 h-5" />
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={logout}
              className="text-muted-foreground hover:text-destructive"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </Button>

            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <nav className="md:hidden py-4 border-t border-border">
            <div className="flex flex-col gap-2">
              {navLinks.map(link => (
                <Link key={link.href} href={link.href}>
                  <span
                    className={`flex items-center gap-3 px-4 py-2 rounded transition-colors ${
                      location === link.href
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-secondary'
                    }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <link.icon className="w-5 h-5" />
                    {link.label}
                  </span>
                </Link>
              ))}
              
              {character && (
                <button
                  onClick={() => {
                    onCharacterSelect();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-3 px-4 py-2 rounded text-muted-foreground hover:bg-secondary"
                >
                  <User className="w-5 h-5" />
                  Change Character
                </button>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
