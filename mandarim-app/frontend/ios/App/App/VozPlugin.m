#import <Foundation/Foundation.h>
#import <Capacitor/Capacitor.h>

// O nome no JavaScript é o mesmo do Android, para o app usar uma ponte só nos dois sistemas (src/ponte.js).
CAP_PLUGIN(VozPlugin, "VozAndroid",
    CAP_PLUGIN_METHOD(estado, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(falar, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(parar, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(instalar, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(ajustes, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(ouvir, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(vibrar, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(guardar, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(recuperar, CAPPluginReturnPromise);
)
