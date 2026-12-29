#!/bin/bash
# Essai sur émulateur : démarrage, puis mise à jour depuis une version ancienne.
P=fr.tridentdulevant.jeu; S=sortie
vue(){ adb exec-out screencap -p > $S/$1.png; }
lire(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml; }
toucher(){ # touche le bouton portant ce texte
  c=$(lire | tr '>' '\n' | grep -i "text=\"$1\"" | head -1 | grep -o 'bounds="[^"]*"' | grep -o '[0-9]*' | tr '\n' ' '); set -- $c
  [ -n "$4" ] && adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); }
adb logcat -c
if [ -f apk/trident-du-levant.apk ]; then
  adb install -r apk/trident-du-levant.apk > $S/installation.txt 2>&1
  adb shell am start -W -n $P/.MainActivity; sleep 25; vue 1-final; lire > $S/1.xml
  adb uninstall $P
fi
adb install -r /tmp/ancien.apk >> $S/installation.txt 2>&1
adb shell am start -W -n $P/.MainActivity; sleep 25; vue 2-proposition; lire > $S/2.xml
toucher "Mettre à jour"; sleep 3; vue 3-pendant; sleep 22; vue 4-apres
adb shell run-as $P ls -R no_backup > $S/versions.txt 2>&1
adb shell run-as $P cat shared_prefs/versions.xml >> $S/versions.txt 2>&1
adb shell am force-stop $P; adb shell svc wifi disable; adb shell svc data disable; sleep 2
adb shell am start -W -n $P/.MainActivity; sleep 15; vue 5-hors-ligne
adb shell run-as $P cat shared_prefs/versions.xml >> $S/versions.txt 2>&1
adb logcat -d | grep -iE "AndroidRuntime|chromium|$P" | tail -150 > $S/journal.txt
true
