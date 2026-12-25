#!/bin/bash
# Run after generating the Cocos iOS project with Cocos 3.8.6.
set -eu
cd "$(dirname "$0")/../.."
proj=build/ios/proj-sim
cmake_bin="${COCOS_CMAKE:-/Applications/Cocos/Creator/3.8.6/CocosCreator.app/Contents/Resources/tools/cmake/bin/cmake}"
"$cmake_bin" -S native/engine/ios -B "$proj" -GXcode -T buildsystem=12 \
  -DCMAKE_SYSTEM_NAME=iOS -DCMAKE_OSX_SYSROOT=iphonesimulator -DCMAKE_OSX_ARCHITECTURES=arm64 \
  -DCMAKE_CXX_COMPILER=clang++ -DCMAKE_C_COMPILER=clang -DRES_DIR="$PWD/build/ios" -DAPP_NAME=Pindou -DLAUNCH_TYPE=Release
cp tools/charm/Podfile.sim "$proj/Podfile"
(cd "$proj" && pod install --no-repo-update)
xcodebuild -jobs 4 -workspace "$proj/Pindou.xcworkspace" -scheme Pindou-mobile -configuration Release \
    -sdk iphonesimulator -destination "generic/platform=iOS Simulator" -derivedDataPath "$PWD/build/ios/dd-sim" \
    ARCHS=arm64 IPHONEOS_DEPLOYMENT_TARGET=15.0 \
    'OTHER_CPLUSPLUSFLAGS=$(inherited) -Wno-error=invalid-specialization -Wno-error=enum-constexpr-conversion -Wno-error=deprecated-declarations -Wno-error=deprecated-non-prototype' build
# CMake can regenerate its intermediate plist during the build. Install the test ID only in the simulator bundle.
app=build/ios/dd-sim/Build/Products/Release-iphonesimulator/Pindou-mobile.app
plutil -replace GADApplicationIdentifier -string 'ca-app-pub-3940256099942544~1458002511' "$app/Info.plist"
codesign --force --sign - "$app"
