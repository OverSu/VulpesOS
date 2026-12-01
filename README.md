<p align="center"><strong>English</strong> · <a href="https://nnsprod.com/git/oversu/VulpesOS/src/branch/main/README.fr.md">Français</a></p>
<p align="center"><img src="docs/media/vulpes-logo.png" width="120" alt="Vulpes OS"></p>
<h1 align="center">Vulpes OS</h1>
<p align="center">Firefox OS fork · Open source</p>

<p align="center">
<a href="https://nnsprod.com/git/oversu/VulpesOS/releases"><img src="https://img.shields.io/badge/Vulpes-2.7%20Preview%2026-0755be?style=flat-square" alt="Vulpes: 2.7 Preview 26"></a>
<img src="https://img.shields.io/badge/Gaia-2.7-0755be?style=flat-square" alt="Gaia: 2.7">
<img src="https://img.shields.io/badge/Gecko-161.0-0099cc?style=flat-square" alt="Gecko: 161.0">
<img src="https://img.shields.io/badge/Tundra-0.2.0-0099cc?style=flat-square" alt="Tundra: 0.2.0">
</p>
<p align="center">
<a href="https://nnsprod.com/git/oversu/VulpesOS/releases"><img src="https://img.shields.io/badge/Android%20APK-Available-26764a?style=flat-square" alt="Android APK: Available"></a>
<a href="#linux"><img src="https://img.shields.io/badge/Desktop-Available-26764a?style=flat-square" alt="Desktop: Available"></a>
<a href="https://vulpes-os.org/devices/pixel-3a.php?lang=en"><img src="https://img.shields.io/badge/Native%20image-Experimental-996516?style=flat-square" alt="Native image: Experimental"></a>
<a href="https://vulpes-os.org/devices/pixel-3a.php?lang=en"><img src="https://img.shields.io/badge/Pixel%203a-Bootable%20and%20usable-26764a?style=flat-square" alt="Pixel 3a: Bootable and usable"></a>
</p>

[Website](https://vulpes-os.org/?lang=en) · [Downloads](https://nnsprod.com/git/oversu/VulpesOS/releases) · [Changelog](CHANGELOG.en.md) · [Report a bug](https://nnsprod.com/git/oversu/VulpesOS/issues)

Vulpes OS picks up where Firefox OS left off, adapting **Gaia**, its interface and HTML/CSS/JavaScript applications, to run on a recent **Gecko** engine.

I’m OverSu, and I develop Vulpes mostly on my own, with help from people who test and contribute to the project. **Vulpes is free and open source, and will stay that way.** There are no plans for subscriptions or paid features.

## Preview 26 · Gecko 161.0 on desktop, Android and Pixel 3a · Tundra 0.2.0 on Pixel

The Linux desktop and Pixel 3a move from Gecko 156.0.1 to **161.0**. On the Pixel, **Tundra 0.2.0** reduces wakeups in standby. Battery-life gains still need measuring. The Home bar follows the active app’s colours and stays hidden during startup and shutdown. The Android APK also moves to **GeckoView 161.0**. All three editions share **Gaia 2.7.0**.

On a Pixel running P25, staging the ARM64 engine before updating the boot partition preserves data. A full first installation **erases the phone**. Both procedures are included in the Sargo archive. [Preview 26 downloads](https://nnsprod.com/git/oversu/VulpesOS/releases/tag/v2.7-preview.26) · [Changelog](CHANGELOG.en.md)

<p align="center">
<a href="https://nnsprod.com/git/oversu/VulpesOS/media/branch/main/docs/media/vulpes-desktop.png"><img src="docs/media/vulpes-desktop.png" width="260" alt="The Gaia home screen"></a>
<a href="https://nnsprod.com/git/oversu/VulpesOS/media/branch/main/docs/media/vulpes-gecko.png"><img src="docs/media/vulpes-gecko.png" width="260" alt="Gaia Settings, system information screen"></a>
</p>
<p align="center"><em>Gaia home screen and Settings · screenshots from the desktop version.</em></p>

## Try Vulpes

| Platform | How to use it |
| --- | --- |
| **Linux** | Run Gaia from source to explore the interface or develop applications. |
| **Android** | Install the [APK from the releases page](https://nnsprod.com/git/oversu/VulpesOS/releases). It runs as an Android application and does not replace your phone’s operating system. |
| **Google Pixel 3a · Sargo** | Experimental native Tundra image. [Hardware support](https://vulpes-os.org/devices/pixel-3a.php?lang=en) |

On the Pixel 3a, **Tundra boots Gecko and Gaia directly** and provides access to the hardware. Droidian was used as a testing environment early in development. It is not included in Vulpes OS, and Tundra is not based on it.


### Linux

You’ll need Linux x86_64, Git, Python 3 and the system libraries required by Firefox.

```sh
git clone https://nnsprod.com/git/oversu/VulpesOS.git
cd VulpesOS
./setup.sh
./run.sh
```

`setup.sh` downloads the Gecko engine selected for this version and verifies its checksum.

### Build the APK

From the repository root:

```sh
cd android
./build-apk.sh
```

The development APK is created in `android/dist/`. A personal build uses its own signing key, so it cannot update an APK signed with the project’s key.

## Contribute

You can test Vulpes, [report an issue](https://nnsprod.com/git/oversu/VulpesOS/issues), improve translations or contribute code. When reporting a bug, include your platform, the version you’re using and the steps to reproduce it.

Development updates and test results are in the [changelog](CHANGELOG.en.md). If you’d like to help cover project costs, the [Support me](https://vulpes-os.org/support.php?lang=en) page explains what your contribution supports.

## Credits and licenses

Thanks to Mozilla, Gaia contributors, Capyloon, Droidian, UBports, libhybris, Debian and AOSP for the code, tools and work that have helped this project.

New Vulpes code is licensed under **MPL 2.0**. Gaia retains its **Apache 2.0** license; other components retain their own licenses and notices. See [LICENSE](LICENSE), [NOTICE](NOTICE) and [Gaia’s license](gaia/LICENSE).

Vulpes OS is an independent project by **OverSu / NNS Production**, with no affiliation with Mozilla.
