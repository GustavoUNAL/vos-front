import { VosHome } from './landing/VosHome'
import '../public-shell.css'
import './landing/vos-home.css'

type Props = {
  theme?: 'dark' | 'light'
  onToggleTheme?: () => void
  onLoginClick?: () => void
  onAccessRequestClick?: () => void
  onHealthLoginClick?: () => void
}

export function LandingView({
  theme = 'light',
  onToggleTheme,
  onLoginClick,
  onAccessRequestClick,
}: Props) {
  return (
    <div className="public-shell landing-v2 vos-home">
      <VosHome
        theme={theme}
        onToggleTheme={onToggleTheme}
        onLoginClick={onLoginClick}
        onStartClick={onAccessRequestClick}
      />
    </div>
  )
}
