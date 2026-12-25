# Convergence source artwork lab v0.1
An isolated renderer, not an app release. Uses original or explicitly authorized source images only. The museum sample workflow checks the Art Institute of Chicago public-domain flag and image metadata before downloading. These paintings are visual stand-ins for permitted release imagery, not album art or listening data. See https://api.artic.edu/docs/.

Run: python -m pip install Pillow==11.3.0; python -m unittest discover -s tools/convergence -p 'test_*.py' -v; python tools/convergence/art_studies.py

Outputs: two PNG compositions, provenance sidecars, source art and a comparison contact sheet. The renderer blends irregular authored regions with intact source pixel cores. It does not yet detect subjects or compose automatically, infer musical emotion, or store a user's music. The next iteration requires inspection of both rendered results, semantic masks, stronger composition selection and a legal asset registry. Reject visually bland or same-looking outputs rather than publish to the founder preview. No production credentials, native packages, user records, or EAS configuration touched.
