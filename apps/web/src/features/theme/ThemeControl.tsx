import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { setThemeMode, type ThemeMode } from './themeSlice';

/**
 * Light/dark control (System, Light, Dark; System by default). The colors are
 * the devwiki theme's in both modes (design/tokens.css, #167).
 */
export function ThemeControl() {
  const dispatch = useAppDispatch();
  const mode = useAppSelector((state) => state.theme.mode);

  return (
    <label className="theme-control">
      <span>Light or dark</span>
      <select value={mode} onChange={(event) => dispatch(setThemeMode(event.target.value as ThemeMode))}>
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
