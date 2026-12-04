श्री भुसार आडत व्यापारी संघ, सोलापूर – वेब ॲप पॅकेज

फाइल्स
- index.html : मुख्य पेज
- app.js : ॲपचे लॉजिक
- firebase-config.js : Firebase प्रकल्प व अधिकृत प्रशासक ईमेल
- style.css : डिझाइन
- manifest.json, sw.js : मोबाईल PWA व कॅश
- firestore.rules : Firestore सुरक्षा नियम
- firestore.indexes.json : Firestore इंडेक्स कॉन्फिगरेशन

महत्त्वाचे सेटअप
1. ZIP मधील सर्व फाइल्स GitHub Pages च्या repository च्या मुख्य (root) भागात Extract करून अपलोड करा. जुनी app.js आणि sw.js पूर्णपणे replace करा.
2. Firebase Console > Authentication > Sign-in method येथे Google provider सुरू ठेवा.
3. Firebase Console > Authentication > Settings > Authorized domains मध्ये puranik121-cell.github.io नोंदलेले आहे याची खात्री करा.
4. Firebase Console > Firestore Database > Rules येथे या पॅकेजमधील firestore.rules मधील नियम Publish करा.
5. फक्त bavsanghsolapur@gmail.com या ईमेलला ॲप प्रवेश देण्यात आला आहे. इतर Google ईमेल नाकारले जातील.
6. GitHub Pages वर अपलोड झाल्यावर ब्राउझरमध्ये जुनी कॅश असल्यास साइटचे cache clear करून पुन्हा उघडा.

या आवृत्तीत असलेली प्रमुख कामे
- Google प्रशासक लॉगिन आणि ईमेल allow-list
- सभासद/कार्यकारिणी नोंदी
- SF/GR पावती क्रमांक, पावती प्रिंट, निवडक अनेक पावत्या A4 वर (प्रति पान दोन), रद्द पावती क्रमांक पुन्हा न वापरणे
- खर्च नोंद व नवीन खर्च खाते
- FD व्याजाचा अंदाज, कर्मचारी पगार/उचल ओपनिंग व कपात नोंद
- बँक/OD नोंदी, इनवर्ड चेक क्लिअर/बाऊन्स, आऊटवर्ड चेक नोंद
- WhatsApp संदेश पूर्वतयारी; संदेश पाठवण्याचा अंतिम Send वापरकर्त्याने करायचा
- आर्थिक वर्ष अहवाल, मासिक अहवाल, JSON backup/import

मर्यादा व तपासणी
- JavaScript syntax तपासणी आणि ZIP integrity तपासणी केली आहे.
- Firebase मधील प्रत्यक्ष Google login, Firestore permissions, तुमच्या खात्यातील विद्यमान डेटावर व्यवहार, आणि Android वरील प्रत्यक्ष वापर हे या पॅकेजमधून बाहेरून प्रमाणित करता येत नाहीत. GitHub Pages वर deploy करून Firebase Console मधील सेटिंग्ज तपासणे आवश्यक आहे.
- FD व्याज हा अंदाज आहे; बँकेच्या प्रमाणपत्रातील प्रत्यक्ष व्याज/दंड/TDS अंतिम मानावा.
- WhatsApp API जोडलेली नाही; प्रत्येक संदेश WhatsApp मध्ये उघडतो आणि Send तुम्ही दाबता.
- हे पॅकेज बँकेशी थेट जोडलेले नाही. खात्यातील प्रत्यक्ष शिल्लक स्वतःच्या बँक स्टेटमेंटशी जुळवून तपासा.
