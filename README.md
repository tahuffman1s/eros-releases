# eros releases

Release files for **eros** (E-Reader Operating System), an independent operating system for the PocketBook InkPad Lite (PB970).

Each [release](../../releases) carries the system image, the boot package, the full image set for [eros-flasher](https://github.com/tahuffman1s/eros-flasher) and a signed `eros-update.json` that [Rosie](https://github.com/tahuffman1s/rosie) uses for over-the-air updates. Signatures use the Rosie release key (`keys/rosie-release.pub` in the Rosie repository).

Each release includes `eros-gpl-source-vX.Y.Z.tar.gz`: the kernel source, the eros kernel patches and configuration, and Buildroot's sources and licence texts for the root file system. Rebuild instructions are in `SOURCE.txt` inside it.
