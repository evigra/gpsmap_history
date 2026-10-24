//import { useService } from "@web/core/utils/hooks";
odoo.define('gpsmap_history.action', function (require) {
    "use strict";

    const Dialog = require('web.Dialog');
    
    var class_gpsmap = require('gpsmap.action');
    var core = require('web.core');
    const _t = core._t;
    var session = require('web.session');
    var rpc = require('web.rpc');
    var QWeb = core.qweb;

    var local = {};
    var simulation_stop = 0;
    var simulation_time = 100;

    local.maphistory = class_gpsmap.extend({
        contentTemplate: 'gpsmaps_maphistory',   
        ////////////////////////////////////////////////
        events: _.extend({}, class_gpsmap.prototype.events, {
            'click button#action_search': function (e) {
                this.positions_search();
                isimulacion = 1;
            },
            'click .type_report': function (e) {
                e.preventDefault();

                var objeto = e.currentTarget;
                var filtro = objeto.getAttribute("filter");

                this.$(".type_report").removeClass("select");
                this.$(".type_report[filter='" + filtro + "']").addClass("select");
            },
            'click button#action_play': function (e) {
                if(_.size(this.data_positions)>0)
                {
                    if(simulation_action == "play")
                    {
                        simulation_action = "stop";
                        this.paint_history(isimulacion);
                    }

                    simulation_action = "play";
                    
                    if(isimulacion == 1)
                        fn_del_locations();
                    
                    $("div#odometer").show();
                    this.paint_history(isimulacion);

                }
            },
            'click button#action_pause': function (e) {
                simulation_action = "pause";
            },
            'click button#action_stop': function (e) {
                isimulacion = 1;
                simulation_action = "stop";
            },
        }),
        ////////////////////////////////////////////////
        start: function() {
            var data = this._super.apply(this, arguments);
            
            this._initMap();
            this.startTime();
            return data;
        },
        ////////////////////////////////////////////////
        _initMap: function(idmap) {
            this.idmap ="maphistory"
            var self=create_map(this);
            this.obj_map=self.obj_map;
        },
        ////////////////////////////////////////////////
        startTime: function() {
            const { DateTime } = luxon;

            var now = DateTime.local();
            var today = now.toFormat('yyyy-LL-dd');

            var start_time = `${today} 07:00`;
            var end_time = `${today} 23:59`;

            this.$('input#start').val(start_time);
            this.$("input#end").val(end_time);
        },
        ////////////////////////////////////////////////
        positions_search:function(argument){
            var model;

            var start_time = this.$("input#start").val();
            var end_time = this.$("input#end").val();

            var filter = this.$("a.type_report.select").attr("filter");
            var option_args = {
                "domain":[start_time, end_time, filter],
            };

            if(this.device_active != 0)
            {    
                option_args["domain"].push(this.device_active);
            }
            model = {
                model:  "gps_positions",
                method: "js_positions_history",
                args:[[],{"data": option_args, "fields": []}],
            };

            rpc.query(model)
            .then(function (result)
            {                
                this.data_positions=result;
                fn_del_locations();
                this.positions_paint(argument);
            }.bind(this));
        },
        ////////////////////////////////////////////////
         paint_history: function(isimulacion)
         {            
            if(_.size(this.data_positions)>0 && this.contentTemplate == "gpsmaps_maphistory")
             {
                 if(_.size(this.data_positions[this.device_active]) > isimulacion)
                 {
                     var vehicle = this.data_positions[this.device_active][isimulacion];
                     if(vehicle["psp"] > 4)
                     {
                         simulation_stop = 0;
                         simulation_time = 900;
                     }
                     else
                     {
                         if(simulation_stop < 20)
                         {
                             simulation_stop = simulation_stop+1;
                             if(simulation_time  ==  900)    simulation_time = 300;
                         }
                         else
                         {
                             if(simulation_time  ==  300)    simulation_time = 5;
                         }
                     }  
                     vehicle["se"] = "simulator";
                     this.locationsMap(vehicle);
 
                     setTimeout(() => {
                         //if(simulation_action == "play" && isimulacion !=1)
                        if(simulation_action == "play" && _.size(this.data_positions[this.device_active]) > isimulacion)
                            fn_del_locations();

                        isimulacion = isimulacion+1;
 
                         if(simulation_action  ==  "play")
                            this.paint_history(isimulacion);
 
                     },simulation_time);
                 }
             }
         },        

    });
    core.action_registry.add('gpsmap_history.maphistory', local.maphistory);
    
});
