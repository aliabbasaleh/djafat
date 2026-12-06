/**
 * The DJAFAT logo and icon, read from the repository's `djafat/` folder and
 * shown as they are (FEAT-025, SPEC-025-02 R1). The only place the site names
 * those files: replace one in `djafat/` and the next build uses it. Nothing is
 * copied into the application. FEAT-029 (SPEC-029-01 R3): the sign-in photo,
 * from the same folder.
 */
import connexionPhoto from '../../../../djafat/connexion.jpg';
import icon from '../../../../djafat/icon.png';
import logo from '../../../../djafat/logo.png';

export { connexionPhoto, icon, logo };
