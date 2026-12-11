package com.moneyos.bridge;

/**
 * Local Rajhi SMS parser. Everything happens on the phone: message text never leaves the
 * device, and messages that are not a completed transaction (verification codes,
 * promotions, balance notices) are dropped here and never reach the network.
 */
public final class SmsParser {

    public static final class Tx {
        public final String kind;      // "debit" | "credit"
        public final long amountMinor; // halalas
        public final String merchant;
        public final String last4;
        Tx(String kind, long amountMinor, String merchant, String last4) {
            this.kind = kind; this.amountMinor = amountMinor; this.merchant = merchant; this.last4 = last4;
        }
    }

    private SmsParser() {}

    private static final String[] OTP_MARKERS = {
        "رمز التحقق", "رمز الدخول", "كود التحقق", "رمز التأكيد", "كلمة المرور لمرة واحدة",
        "verification code", "one time password", "otp", "do not share", "لا تشاركه"
    };
    private static final String[] PROMO_MARKERS = {
        "عرض", "خصم خاص", "تمويل", "بطاقة جديدة", "تخفيضات", "احصل على", "سجل الآن",
        "offer", "promotion", "apply now", "limited time"
    };

    /** Returns null when the message is not a completed transaction. */
    public static Tx parse(String sender, String body) {
        if (body == null) return null;
        String t = body.replace("\u200f", "").replace("\u200e", "").trim();
        String low = t.toLowerCase();
        boolean fromRajhi = (sender != null && low.contains("rajhi")) || t.contains("الراجحي");
        if (!fromRajhi) return null;
        for (String m : OTP_MARKERS) if (low.contains(m.toLowerCase())) return null;
        for (String m : PROMO_MARKERS) if (low.contains(m.toLowerCase())) return null;

        String kind;
        if (matchesAny(low, new String[]{"خصم", "شراء", "سحب", "دفع", "purchase", "debited", "withdraw"})) kind = "debit";
        else if (matchesAny(low, new String[]{"إيداع", "ايداع", "راتب", "أضيف", "اضيف", "credit", "deposited", "salary"})) kind = "credit";
        else return null;

        Long amount = firstAmount(t);
        if (amount == null || amount <= 0) return null;

        String merchant = afterWord(t, "لدى");
        if (merchant.isEmpty()) merchant = afterWord(t, "عند");
        if (merchant.isEmpty() && kind.equals("debit")) merchant = "حركة بنكية";
        if (merchant.isEmpty()) merchant = "إيداع من البنك";

        return new Tx(kind, amount, merchant, last4(t));
    }

    private static boolean matchesAny(String haystack, String[] needles) {
        for (String n : needles) if (haystack.contains(n.toLowerCase())) return true;
        return false;
    }

    private static Long firstAmount(String t) {
        java.util.regex.Matcher m = java.util.regex.Pattern
            .compile("(\\d[\\d,]*(?:\\.\\d{1,2})?)").matcher(t);
        while (m.find()) {
            String raw = m.group(1).replace(",", "");
            // skip a bare 4-digit card tail
            if (raw.length() == 4 && !raw.contains(".")) continue;
            try {
                java.math.BigDecimal v = new java.math.BigDecimal(raw);
                return v.movePointRight(2).setScale(0, java.math.RoundingMode.HALF_UP).longValue();
            } catch (Exception ignored) { }
        }
        return null;
    }

    private static String afterWord(String t, String word) {
        int i = t.indexOf(word);
        if (i < 0) return "";
        String rest = t.substring(i + word.length()).trim();
        int cut = rest.length();
        for (char c : new char[]{'.', ',', ';', '،'}) {
            int j = rest.indexOf(c);
            if (j >= 0 && j < cut) cut = j;
        }
        String out = rest.substring(0, cut).trim();
        return out.length() > 60 ? out.substring(0, 60) : out;
    }

    private static String last4(String t) {
        java.util.regex.Matcher m = java.util.regex.Pattern
            .compile("(?:\\*{2,}|x{2,}|\\.{2,})\\s*(\\d{4})").matcher(t);
        if (m.find()) return m.group(1);
        m = java.util.regex.Pattern.compile("المنتهية\\s*ب[ـ]?\\s*(\\d{4})").matcher(t);
        if (m.find()) return m.group(1);
        return "";
    }
}
