import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import printJS from 'print-js';

export const printService = {
  /**
   * High-Performance Hardware Bypass PDF Capture
   */
  printAsSystemPdf: async (elementIds: string | string[], title: string = 'Print Document') => {
    const ids = Array.isArray(elementIds) ? elementIds : [elementIds];

    try {
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });

      for (let i = 0; i < ids.length; i++) {
        const element = document.getElementById(ids[i]);
        if (!element) continue;

        // Force "Snapshot visibility"
        // html2canvas MUST see the element as non-zero opacity
        const originalOpacity = element.style.opacity;
        const originalZIndex = element.style.zIndex;

        element.style.opacity = '1';
        element.style.zIndex = '9999';

        // Brief delay to let the browser repaint
        await new Promise(resolve => setTimeout(resolve, 100));

        // Reset scroll position before capture to prevent clipping
        window.scrollTo(0, 0);

        const canvas = await html2canvas(element, {
          scale: 2, // 2x is plenty for hardware cards and much safer for Windows print drivers
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
          allowTaint: false, // Safer than true
          onclone: (clonedDoc: Document) => {
            const clonedEl = clonedDoc.getElementById(ids[i]);
            if (clonedEl) {
              clonedEl.style.opacity = '1';
              clonedEl.style.zIndex = '999999';
              clonedEl.style.visibility = 'visible';
              // Force parents to show as well in the clone
              let parent = clonedEl.parentElement;
              while (parent) {
                parent.style.opacity = '1';
                parent.style.visibility = 'visible';
                parent = parent.parentElement;
              }
            }
          }
        } as any);

        // Restore original state immediately
        element.style.opacity = originalOpacity;
        element.style.zIndex = originalZIndex;

        const imgData = canvas.toDataURL('image/jpeg', 0.95);

        if (i > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, 0, 297, 210);
      }

      const pdfBlob = pdf.output('blob');
      const pdfUrl = URL.createObjectURL(pdfBlob);

      printJS({
        printable: pdfUrl,
        type: 'pdf',
        onPrintDialogClose: () => {
          URL.revokeObjectURL(pdfUrl);
        }
      });

    } catch (error) {
      console.error('Bypass PDF Capture Failed:', error);
    }
  },

  printHtml: (html: string, title: string = 'Print Document') => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.name = 'print_iframe';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) return;
    doc.open();
    doc.write(html);
    doc.close();
    const frameWindow = iframe.contentWindow;
    if (frameWindow) {
      frameWindow.focus();
      setTimeout(() => {
        frameWindow.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1000);
      }, 500);
    }
  }
};