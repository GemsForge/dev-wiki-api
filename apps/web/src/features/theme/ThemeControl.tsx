import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { setThemeMode, type ThemeMode } from './themeSlice';

export function ThemeControl() {
  const dispatch = useAppDispatch();
  const mode = useAppSelector((state) => state.theme.mode);

  return (
    <label className="theme-control">
      <span>Theme</span>
      <select value={mode} onChange={(event) => dispatch(setThemeMode(event.target.value as ThemeMode))}>
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
