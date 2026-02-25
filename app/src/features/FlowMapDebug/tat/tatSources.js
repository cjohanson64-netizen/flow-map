import root from "../../../tat/flowmap/root.tat?raw";
import bodyFront from "../../../tat/flowmap/canonical/body.front.tat?raw";
import bodyBack from "../../../tat/flowmap/canonical/body.back.tat?raw";
import anatomySystems from "../../../tat/flowmap/overlays/anatomy.systems.tat?raw";
import chakraOverlay from "../../../tat/flowmap/overlays/chakra.7classic.tat?raw";
import meridiansOverlay from "../../../tat/flowmap/overlays/tcm.meridians.tat?raw";
import anatomyConcepts from "../../../tat/flowmap/concepts/anatomy.tat?raw";
import chakraConcepts from "../../../tat/flowmap/concepts/chakra7.tat?raw";
import tcmConcepts from "../../../tat/flowmap/concepts/tcm.tat?raw";

export const tatSources = {
  "tat/flowmap/root.tat": root,
  "tat/flowmap/canonical/body.front.tat": bodyFront,
  "tat/flowmap/canonical/body.back.tat": bodyBack,
  "tat/flowmap/overlays/anatomy.systems.tat": anatomySystems,
  "tat/flowmap/overlays/chakra.7classic.tat": chakraOverlay,
  "tat/flowmap/overlays/tcm.meridians.tat": meridiansOverlay,
  "tat/flowmap/concepts/anatomy.tat": anatomyConcepts,
  "tat/flowmap/concepts/chakra7.tat": chakraConcepts,
  "tat/flowmap/concepts/tcm.tat": tcmConcepts,
};

export const tatSourceEntries = Object.entries(tatSources);
