// SPDX-License-Identifier: GPL-3.0-only
package main

import (
	"bytes"
	"encoding/base64"
	"gitlab.com/ubports/development/core/nuntium/mms"
	"testing"
	"time"
)

func TestEncodePhotoAndText(t *testing.T) {
	result, err := run(Request{Operation: "encode", Recipients: []string{"+15550199"}, Parts: []Part{{"text.txt", "text/plain", []byte("MMS test é")}, {"photo.jpg", "image/jpeg", []byte{255, 216, 255, 217}}}})
	if err != nil {
		t.Fatal(err)
	}
	data := result.(map[string]any)["data"].([]byte)
	message := mms.NewMRetrieveConf("")
	message.Type = mms.TYPE_SEND_REQ
	if err = mms.NewDecoder(data).Decode(message); err != nil {
		t.Fatal(err)
	}
	if len(message.Attachments) != 2 || string(message.Attachments[0].Data) != "MMS test é" {
		t.Fatalf("lost parts: %d", len(message.Attachments))
	}
}
func TestSendRequiresMatchingConfirmation(t *testing.T) {
	// M-Send.conf: transaction 't', MMS 1.1, status OK.
	data, _ := base64.StdEncoding.DecodeString("jIGYdACNkZKA")
	value, err := run(Request{Operation: "response", Data: data, Transaction: "t"})
	if err != nil || !value.(map[string]any)["accepted"].(bool) {
		t.Fatal(value, err)
	}
	if _, err = run(Request{Operation: "response", Data: data, Transaction: "other"}); err == nil {
		t.Fatal("accepted unrelated response")
	}
}
func TestLimits(t *testing.T) {
	if _, err := run(Request{Operation: "retrieve", Data: make([]byte, limit+1)}); err == nil {
		t.Fatal("oversize accepted")
	}
}

func TestNotificationWithoutExpiry(t *testing.T) {
	// WSP push, MMS content type, application id, then M-Notification.ind.
	data := []byte{1, 6, 3, 0xbe, 0xaf, 0x84, 0x8c, 0x82, 0x98, 't', 0, 0x8d, 0x91, 0x83}
	data = append(data, []byte("http://mmsc.invalid/test")...)
	before := time.Now().Add(mms.ExpiryDefaultDuration).Unix()
	result, err := run(Request{Operation: "notification", Data: append(data, 0)})
	if err != nil {
		t.Fatal(err)
	}
	expires := result.(map[string]any)["expires"].(int64)
	if expires < before || expires > time.Now().Add(mms.ExpiryDefaultDuration).Unix() {
		t.Fatal(expires)
	}
}

func TestGaiaPresentationRoot(t *testing.T) {
	parts := []Part{{"slide.png", "image/png", []byte("image")}, {"smil.xml", "application/smil", []byte("<smil><body/></smil>")}}
	result, err := run(Request{Operation: "encode", Recipients: []string{"5550199"}, Parts: parts})
	if err != nil {
		t.Fatal(err)
	}
	wire := result.(map[string]any)["data"].([]byte)
	if bytes.Count(wire, []byte("<smil.xml>")) != 2 {
		t.Fatal("SMIL root and part must refer to the same content ID")
	}
}
