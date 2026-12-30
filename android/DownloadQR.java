import com.google.zxing.*;
import com.google.zxing.common.*;
import com.google.zxing.qrcode.*;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import java.io.File;
import java.util.Map;

public class DownloadQR {
    public static void main(String[] args) throws Exception {
        BitMatrix bits = new QRCodeWriter().encode(args[0], BarcodeFormat.QR_CODE, 296, 296,
                Map.of(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M, EncodeHintType.MARGIN, 4));
        int n = bits.getWidth();
        BufferedImage img = new BufferedImage(n,n,BufferedImage.TYPE_INT_RGB);
        for(int x=0;x<n;x++) for(int y=0;y<n;y++)
            img.setRGB(x,y,bits.get(x,y)?0x062f2c:0xffffff);
        File file = new File(args[1]);
        ImageIO.write(img,"png",file);
        int[] rgb=ImageIO.read(file).getRGB(0,0,n,n,null,0,n);
        Result read=new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(n,n,rgb))));
        if(!args[0].equals(read.getText()))throw new IllegalStateException("QR mismatch");
        System.out.println(read.getText());
    }
}
