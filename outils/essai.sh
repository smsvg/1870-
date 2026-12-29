#!/bin/bash
# Essai sur émulateur : démarrage, puis mise à jour depuis une version ancienne.
P=fr.tridentdulevant.jeu; S=sortie
vue(){ adb exec-out screencap -p > $S/$1.png; }
lire(){ adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml; }
toucher(){ # touche ce qui commence par ce texte, en faisant défiler si besoin
  for n in 1 2 3 4 5 6 7 8 9; do
    x=$(lire); [ ${#x} -lt 2500 ] && { sleep 3; x=$(lire); }; [ ${#x} -lt 2500 ] && { sleep 5; x=$(lire); }
    c=$(echo "$x" | tr '>' '\n' | grep -i "text=\"$1" | head -1 | grep -o 'bounds="[^"]*"' | grep -oE '[0-9]+' | tr '\n' ' ')
    read -r a b d e <<< "$c"
    if [ -n "$e" ] && [ $((e-b)) -gt 30 ] && [ $(((b+e)/2)) -gt 250 ] && [ $(((b+e)/2)) -lt 2250 ]; then adb shell input tap $(((a+d)/2)) $(((b+e)/2)); echo "touché : $1" >> $S/etapes.txt; return; fi
    adb shell input swipe 540 1700 540 900 300; sleep 1
  done; echo "introuvable : $1" >> $S/etapes.txt; }
adb shell settings put secure immersive_mode_confirmations confirmed
adb logcat -G 16M; adb logcat -c
if [ -f apk/trident-du-levant.apk ]; then
  adb install -r apk/trident-du-levant.apk > $S/installation.txt 2>&1
  adb shell am start -W -n $P/.MainActivity; sleep 20; vue 1-final
  toucher "Verrou de Sicile"; sleep 12; vue 1b-mission; adb shell pidof $P > $S/vie.txt; adb shell input keyevent 4; sleep 2; vue 1c-retour; adb shell pidof $P >> $S/vie.txt
  adb shell input keyevent 4; sleep 2; toucher "Lancer"; sleep 45; vue 1d-en-cours; toucher "Flotte"; sleep 2; vue 1e-flotte; toucher "Charles de Gaulle"; sleep 3; toucher "3D"; sleep 15; vue 1f-3d; adb shell input keyevent 4; sleep 3; vue 1g-retour-carte; adb shell pidof $P >> $S/vie.txt
  adb logcat -b crash -d > $S/plantage.txt; adb logcat -b events -d | grep -E "$P|am_kill|am_crash|low_memory" | tail -60 > $S/evenements.txt
  adb logcat -d | grep -E "TridentRetour|lowmemorykiller|chromium|cr_|libc |DEBUG|Zygote" | tail -80 > $S/moteur.txt
  adb uninstall $P
fi
adb install -r /tmp/ancien.apk >> $S/installation.txt 2>&1
adb shell am start -W -n $P/.MainActivity; sleep 25; vue 2-proposition; lire > $S/2.xml
toucher "Plus tard"; sleep 1; toucher "Verrou de Sicile"; sleep 12; adb shell input keyevent 3; sleep 3
adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity; sleep 20; vue 2b-reprise
toucher "Mettre à jour"; sleep 3; vue 3-pendant; sleep 22; vue 4-apres
adb shell run-as $P ls -R no_backup > $S/versions.txt 2>&1
adb shell run-as $P cat shared_prefs/versions.xml >> $S/versions.txt 2>&1
adb shell am force-stop $P; adb shell svc wifi disable; adb shell svc data disable; sleep 2
adb shell am start -W -n $P/.MainActivity; sleep 15; vue 5-hors-ligne; toucher "Reprendre la partie"; sleep 8; vue 6-partie-gardee
adb shell run-as $P cat shared_prefs/versions.xml >> $S/versions.txt 2>&1
adb logcat -d | grep -iE "AndroidRuntime|chromium|$P" | tail -150 > $S/journal.txt
true
