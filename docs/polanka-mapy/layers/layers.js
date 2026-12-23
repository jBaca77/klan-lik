var wms_layers = [];

var lyr_ortofotomapageoportalgovpl_0 = new ol.layer.Tile({
                            source: new ol.source.TileWMS(({
                              url: "https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/HighResolution",
                              attributions: ' ',
                              params: {
                                "LAYERS": "Raster",
                                "TILED": "true",
                                "VERSION": "1.3.0"},
                            })),
                            title: 'ortofotomapa geoportal.gov.pl',
                            popuplayertitle: 'ortofotomapa geoportal.gov.pl',
                            type: '',
                            opacity: 1.000000,
                            
                            
                          });
              wms_layers.push([lyr_ortofotomapageoportalgovpl_0, 0]);
var lyr_zdjcielotnicze1944_1 = new ol.layer.Image({
        opacity: 0.8,
        
    title: 'zdjęcie lotnicze 1944<br />' ,
        
        
        source: new ol.source.ImageStatic({
            url: "./layers/zdjcielotnicze1944_1.png",
            attributions: ' ',
            projection: 'EPSG:3857',
            alwaysInRange: true,
            imageExtent: [2416812.455537, 6393648.424129, 2419346.669880, 6396278.073735]
        })
    });
var lyr_katastergalicyjski18511853_2 = new ol.layer.Image({
        opacity: 0.6,
        
    title: 'kataster galicyjski 1851/1853<br />' ,
        
        
        source: new ol.source.ImageStatic({
            url: "./layers/katastergalicyjski18511853_2.webp",
            attributions: ' ',
            projection: 'EPSG:3857',
            alwaysInRange: true,
            imageExtent: [2414545.028803, 6390278.187672, 2419446.152244, 6396937.799084]
        })
    });

lyr_ortofotomapageoportalgovpl_0.setVisible(true);lyr_zdjcielotnicze1944_1.setVisible(true);lyr_katastergalicyjski18511853_2.setVisible(true);
var layersList = [lyr_ortofotomapageoportalgovpl_0,lyr_zdjcielotnicze1944_1,lyr_katastergalicyjski18511853_2];
