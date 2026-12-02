import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  containVehicleInStage,
  resolveStageObstacleCollisions,
  resolveStageSurface,
} from '../stages/contract.js';
import { mergeVehiclePhysics } from '../vehicles/contract.js';
import { soundEngine } from '../audio/soundEngine.js';

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(0, 0.72, 2.0);
const _carQuat = new THREE.Quaternion();
const _carEuler = new THREE.Euler(0, 0, 0, 'YXZ');

function safeSetKinematicPose(body, pos, rot) {
  if (!body) return;
  try {
    if (typeof body.isValid === 'function' && !body.isValid()) return;
    body.setNextKinematicTranslation(pos);
    body.setNextKinematicRotation(rot);
  } catch {
    // Ignore transient freed Rapier WASM handle during Physics teardown/remount
  }
}

export default function DriveController({
  enabled,
  vehicle,
  stage,
  carAssemblyRef,
  driveStateRef,
  followLightRef,
  followLightTargetRef,
  rapierCarBodyRef,
  onTelemetry,
}) {
  const { camera } = useThree();
  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    handbrake: false,
  });

  const lastHudEmitRef = useRef(0);
  const physics = useMemo(() => mergeVehiclePhysics(vehicle?.physics), [vehicle]);
  const surface = useMemo(() => resolveStageSurface(stage), [stage]);
  const spec = vehicle?.spec || {};
  const frontWheelR = spec.frontWheelR ?? 0.355;
  const rearWheelR = spec.rearWheelR ?? 0.368;
  const wheelbase = spec.wheelbase ?? 2.72;
  const frontTrackX = spec.frontTrackX ?? 0.84;
  const tailIdleEmissive = vehicle?.audio?.tailLightIdleEmissive ?? 4.8;
  const tailBrakeEmissive = vehicle?.audio?.tailLightBrakeEmissive ?? 8.5;

  // Reset car cleanly to stage origin whenever switching stage while driving
  useEffect(() => {
    if (!enabled) return;
    const s = driveStateRef.current;
    s.x = 0;
    s.z = 0;
    s.heading = 0;
    s.speed = 0;
    s.steerAngle = 0;
    s.throttle = 0;
    s.braking = false;
    s.heaveY = 0;
    s.heaveVel = 0;
    s.pitch = 0;
    s.pitchVel = 0;
    s.roll = 0;
    s.rollVel = 0;
    s.wheelY = [frontWheelR, frontWheelR, rearWheelR, rearWheelR];
    s.wheelBounceVel = [0, 0, 0, 0];
    _currentLookAt.set(0, 0.72, 2.2);
  }, [enabled, stage?.id, driveStateRef, frontWheelR, rearWheelR]);

  // Keyboard listener (WASD + Arrow Keys + Space + R reset)
  useEffect(() => {
    if (!enabled) {
      keysRef.current = { forward: false, backward: false, left: false, right: false, handbrake: false };
      return;
    }

    const resetCar = () => {
      const s = driveStateRef.current;
      s.x = 0;
      s.z = 0;
      s.heading = 0;
      s.speed = 0;
      s.steerAngle = 0;
      s.throttle = 0;
      s.braking = false;
      s.heaveY = 0;
      s.heaveVel = 0;
      s.pitch = 0;
      s.pitchVel = 0;
      s.roll = 0;
      s.rollVel = 0;
      s.wheelY = [frontWheelR, frontWheelR, rearWheelR, rearWheelR];
      s.wheelBounceVel = [0, 0, 0, 0];
    };

    const onKeyDown = (e) => {
      const code = e.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }
      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.forward = true;
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.backward = true;
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = true;
      if (code === 'Space') keysRef.current.handbrake = true;
      if (code === 'KeyR') resetCar();
    };

    const onKeyUp = (e) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.forward = false;
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.backward = false;
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = false;
      if (code === 'Space') keysRef.current.handbrake = false;
    };

    const onBlur = () => {
      keysRef.current = { forward: false, backward: false, left: false, right: false, handbrake: false };
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    // Initialize chase camera smoothly behind vehicle upon entering Drive Mode
    const s = driveStateRef.current;
    _currentLookAt.set(
      s.x + Math.sin(s.heading) * 2.2,
      0.72,
      s.z + Math.cos(s.heading) * 2.2
    );

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [enabled, driveStateRef, frontWheelR, rearWheelR]);

  // Reset vehicle cleanly back to studio origin when leaving Drive Mode
  useEffect(() => {
    const assembly = carAssemblyRef.current;
    if (!enabled && assembly) {
      const s = driveStateRef.current;
      s.x = 0;
      s.z = 0;
      s.heading = 0;
      s.speed = 0;
      s.steerAngle = 0;
      s.throttle = 0;
      s.braking = false;
      s.heaveY = 0;
      s.heaveVel = 0;
      s.pitch = 0;
      s.pitchVel = 0;
      s.roll = 0;
      s.rollVel = 0;
      s.wheelY = [frontWheelR, frontWheelR, rearWheelR, rearWheelR];
      s.wheelBounceVel = [0, 0, 0, 0];

      assembly.group?.position.set(0, 0, 0);
      assembly.group?.rotation.set(0, 0, 0);
      assembly.chassisGroup?.position.set(0, 0, 0);
      assembly.chassisGroup?.rotation.set(0, 0, 0);
      (assembly.wheels || []).forEach((w) => {
        w.steerPivot.position.set(w.baseX, w.baseY, w.baseZ);
        w.steerPivot.rotation.set(0, 0, 0);
      });
      if (assembly.tailLedMat) {
        assembly.tailLedMat.emissiveIntensity = tailIdleEmissive;
      }

      if (camera.isPerspectiveCamera && Math.abs(camera.fov - 35) > 0.1) {
        camera.fov = 35;
        camera.updateProjectionMatrix();
      }

      // Restore studio spotlight (scaled to vehicle length) & Rapier collider to origin
      const studioScale = Math.max(1, (spec.length || 4.6) / 4.6);
      if (followLightRef?.current) {
        followLightRef.current.position.set(
          -4.2 * studioScale,
          6.8 * Math.min(studioScale, 2.0),
          3.6 * studioScale
        );
      }
      if (followLightTargetRef?.current) {
        followLightTargetRef.current.position.set(0, 0, 0);
      }
      safeSetKinematicPose(
        rapierCarBodyRef?.current,
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 0, w: 1 }
      );
      soundEngine.stopDriveMotor();
    }
  }, [
    enabled,
    carAssemblyRef,
    driveStateRef,
    camera,
    followLightRef,
    followLightTargetRef,
    rapierCarBodyRef,
    frontWheelR,
    rearWheelR,
    tailIdleEmissive,
  ]);

  useFrame((state, rawDelta) => {
    if (!enabled) return;
    const assembly = carAssemblyRef.current;
    if (!assembly) return;

    const dt = Math.min(rawDelta, 0.04);
    const s = driveStateRef.current;
    const k = keysRef.current;

    // ------------------------------------------------------------------------
    // 1. LONGITUDINAL PHYSICS (modulated by active stage surface grip/drag)
    // ------------------------------------------------------------------------
    const {
      maxFwdSpeed,
      maxRevSpeed,
      accelForce,
      brakeForce,
      handbrakeForce,
      reverseForce,
      aeroDragCoeff,
      rollingResist,
      maxSteerLowSpeed,
      maxSteerHighSpeed,
      suspensionStiffness,
      suspensionDamping,
      maxDroop: droopLimit,
      maxCompress: compressLimit,
      chaseCam,
    } = physics;

    const effAccel = accelForce * (0.65 + 0.35 * surface.gripMultiplier);
    const effBrake = brakeForce * surface.brakeMultiplier;
    const effHandbrake = handbrakeForce * surface.brakeMultiplier;
    const effRollResist = rollingResist * surface.rollingResistMultiplier;

    const targetThrottle = k.forward ? 1 : 0;
    s.throttle += (targetThrottle - s.throttle) * Math.min(1, dt * 2.8);

    let longAccel = 0;
    let isBraking = false;

    if (k.handbrake) {
      isBraking = true;
      if (Math.abs(s.speed) > 0.15) {
        longAccel -= Math.sign(s.speed) * effHandbrake;
      } else {
        s.speed = 0;
      }
    } else if (k.forward) {
      if (s.speed < -0.4) {
        isBraking = true;
        longAccel += effBrake;
      } else {
        const speedRatio = Math.max(0, s.speed) / maxFwdSpeed;
        const torqueCurve = effAccel * (1 - 0.58 * speedRatio * speedRatio);
        longAccel += s.throttle * torqueCurve;
      }
    } else if (k.backward) {
      if (s.speed > 0.5) {
        isBraking = true;
        longAccel -= effBrake;
      } else {
        const revRatio = Math.abs(Math.min(0, s.speed)) / Math.abs(maxRevSpeed);
        longAccel -= reverseForce * (1 - 0.55 * revRatio);
      }
    }

    // Natural rolling resistance + quadratic aerodynamic drag
    if (Math.abs(s.speed) > 0.02) {
      const aeroDrag = aeroDragCoeff * s.speed * Math.abs(s.speed);
      const rollResist = Math.sign(s.speed) * effRollResist;
      longAccel -= aeroDrag + rollResist;
    } else if (!k.forward && !k.backward) {
      s.speed = 0;
    }

    const prevSpeed = s.speed;
    s.speed = THREE.MathUtils.clamp(s.speed + longAccel * dt, maxRevSpeed, maxFwdSpeed);
    if (!k.forward && !k.backward && Math.sign(prevSpeed) !== Math.sign(s.speed)) {
      s.speed = 0;
    }
    s.braking = isBraking;

    // ------------------------------------------------------------------------
    // 2. FRONT-WHEEL STEERING & BICYCLE-MODEL YAW (+X = Driver Left, -X = Right)
    // ------------------------------------------------------------------------
    const absSpeed = Math.abs(s.speed);
    const steerInput = (k.left ? 1 : 0) - (k.right ? 1 : 0);
    const speedFactor = THREE.MathUtils.clamp(absSpeed / 45.0, 0, 1);
    const maxSteerAngle = THREE.MathUtils.lerp(maxSteerLowSpeed, maxSteerHighSpeed, speedFactor);
    const targetSteer = steerInput * maxSteerAngle;
    const steerRate = (steerInput !== 0 ? 2.7 : 4.2) * (0.65 + 0.35 * surface.gripMultiplier);
    s.steerAngle += (targetSteer - s.steerAngle) * Math.min(1, dt * steerRate);

    let yawRate = 0;
    if (absSpeed > 0.05) {
      yawRate = (s.speed / wheelbase) * Math.tan(s.steerAngle) * (0.72 + 0.28 * surface.gripMultiplier);
      s.heading += yawRate * dt;
    }

    // Advance world position, resolve solid obstacle collisions & enforce stage boundary
    const sinH = Math.sin(s.heading);
    const cosH = Math.cos(s.heading);
    s.x += sinH * s.speed * dt;
    s.z += cosH * s.speed * dt;

    const collision = resolveStageObstacleCollisions(s, stage, spec, sinH, cosH);
    if (collision.hit && collision.impactSpeed > 1.2) {
      soundEngine.playBump(Math.min(collision.impactSpeed * 0.24, 3.2));
    }

    const { wrappedDeltaZ } = containVehicleInStage(s, stage, sinH, cosH);
    if (wrappedDeltaZ) {
      camera.position.z += wrappedDeltaZ;
      _currentLookAt.z += wrappedDeltaZ;
    }

    // ------------------------------------------------------------------------
    // 3. 4-WHEEL INDEPENDENT SPRING-DAMPER SUSPENSION OVER STAGE TERRAIN
    // ------------------------------------------------------------------------
    const evalGroundHeight = stage?.getGroundHeight || (() => 0);
    const wheels = assembly.wheels || [];
    const wheelOffsets = [0, 0, 0, 0];
    const subSteps = 2;
    const subDt = dt / subSteps;

    for (let step = 0; step < subSteps; step++) {
      for (let i = 0; i < wheels.length; i++) {
        const w = wheels[i];
        const wx = s.x + w.baseX * cosH + w.baseZ * sinH;
        const wz = s.z - w.baseX * sinH + w.baseZ * cosH;

        const groundY = evalGroundHeight(wx, wz);
        const surfaceHubY = groundY + w.radius;

        let wy = s.wheelY[i] ?? w.baseY;
        let wv = s.wheelBounceVel[i] ?? 0;

        const restY = w.baseY + s.heaveY;
        const springForce = (restY - wy) * suspensionStiffness - wv * suspensionDamping - 6.5;
        wv += springForce * subDt;
        wy += wv * subDt;

        if (wy < surfaceHubY) {
          const climbSpeed = (surfaceHubY - wy) / subDt;
          wy = surfaceHubY;
          const kick = Math.min(climbSpeed * 0.42, 3.2);
          if (kick > 0.65 && step === 0) {
            soundEngine.playBump(kick);
          }
          wv = Math.max(wv, kick);
        }

        const maxDroop = Math.max(surfaceHubY, w.baseY + s.heaveY - droopLimit);
        const maxCompress = w.baseY + s.heaveY + compressLimit;
        if (wy > maxCompress) {
          wy = maxCompress;
          if (wv > 0) wv *= 0.25;
        } else if (wy < maxDroop) {
          wy = maxDroop;
        }

        s.wheelY[i] = wy;
        s.wheelBounceVel[i] = wv;
        wheelOffsets[i] = wy - w.baseY;
      }

      // Sprung chassis 3-DOF dynamics driven by the 4 independent wheel forces
      const avgWheelLift = (wheelOffsets[0] + wheelOffsets[1] + wheelOffsets[2] + wheelOffsets[3]) * 0.25;
      const heaveAcc = (avgWheelLift - s.heaveY) * 58.0 - s.heaveVel * 9.2;
      s.heaveVel += heaveAcc * subDt;
      s.heaveY = THREE.MathUtils.clamp(s.heaveY + s.heaveVel * subDt, -0.06, 0.34);

      const frontAvg = (wheelOffsets[0] + wheelOffsets[1]) * 0.5;
      const rearAvg = (wheelOffsets[2] + wheelOffsets[3]) * 0.5;
      const terrainPitch = -(frontAvg - rearAvg) / wheelbase;
      const accelPitch = THREE.MathUtils.clamp(-longAccel * 0.0028, -0.038, 0.042);
      const targetPitch = terrainPitch * 0.85 + accelPitch;
      const pitchAcc = (targetPitch - s.pitch) * 48.0 - s.pitchVel * 8.5;
      s.pitchVel += pitchAcc * subDt;
      s.pitch = THREE.MathUtils.clamp(s.pitch + s.pitchVel * subDt, -0.14, 0.14);

      const rightAvg = (wheelOffsets[0] + wheelOffsets[2]) * 0.5;
      const leftAvg = (wheelOffsets[1] + wheelOffsets[3]) * 0.5;
      const terrainRoll = (leftAvg - rightAvg) / (frontTrackX * 2.0);
      const lateralG = s.speed * yawRate;
      const cornerRoll = THREE.MathUtils.clamp(
        lateralG * 0.0055 * surface.lateralRollMultiplier,
        -0.055,
        0.055
      );
      const targetRoll = terrainRoll * 0.9 + cornerRoll;
      const rollAcc = (targetRoll - s.roll) * 54.0 - s.rollVel * 8.8;
      s.rollVel += rollAcc * subDt;
      s.roll = THREE.MathUtils.clamp(s.roll + s.rollVel * subDt, -0.16, 0.16);
    }

    // ------------------------------------------------------------------------
    // 4. APPLY TRANSFORMS TO CHASSIS, WHEELS, BRAKE LIGHTS & RAPIER COLLIDER
    // ------------------------------------------------------------------------
    assembly.group.position.set(s.x, 0, s.z);
    assembly.group.rotation.set(0, s.heading, 0);

    if (assembly.chassisGroup) {
      assembly.chassisGroup.position.set(0, s.heaveY, 0);
      assembly.chassisGroup.rotation.set(s.pitch, 0, s.roll);
    }

    for (let i = 0; i < wheels.length; i++) {
      const w = wheels[i];
      w.steerPivot.position.set(w.baseX, s.wheelY[i] ?? w.baseY, w.baseZ);

      if (w.isFront) {
        let wheelSteer = s.steerAngle;
        if (s.steerAngle > 0.005) {
          wheelSteer = w.baseX > 0 ? s.steerAngle * 1.12 : s.steerAngle * 0.90;
        } else if (s.steerAngle < -0.005) {
          wheelSteer = w.baseX < 0 ? s.steerAngle * 1.12 : s.steerAngle * 0.90;
        }
        w.steerPivot.rotation.y = wheelSteer;
      }

      w.spinGroup.rotation.x += (s.speed * dt) / w.radius;
    }

    const fanRotors = assembly.fanRotors || [];
    if (fanRotors.length > 0) {
      const fanSpeed = 2.4 + absSpeed * 0.85;
      for (let i = 0; i < fanRotors.length; i++) {
        fanRotors[i].rotation.z += dt * (i % 2 === 0 ? fanSpeed : -fanSpeed);
      }
    }

    if (assembly.tailLedMat) {
      const targetEmissive = isBraking ? tailBrakeEmissive : tailIdleEmissive;
      assembly.tailLedMat.emissiveIntensity +=
        (targetEmissive - assembly.tailLedMat.emissiveIntensity) * Math.min(1, dt * 14);
    }

    if (rapierCarBodyRef?.current) {
      _carEuler.set(s.pitch, s.heading, s.roll, 'YXZ');
      _carQuat.setFromEuler(_carEuler);
      safeSetKinematicPose(
        rapierCarBodyRef.current,
        { x: s.x, y: s.heaveY, z: s.z },
        { x: _carQuat.x, y: _carQuat.y, z: _carQuat.z, w: _carQuat.w }
      );
    }

    if (followLightRef?.current) {
      followLightRef.current.position.set(s.x - 4.2, 6.8 + s.heaveY, s.z + 3.6);
    }
    if (followLightTargetRef?.current) {
      followLightTargetRef.current.position.set(s.x, s.heaveY, s.z);
    }

    // ------------------------------------------------------------------------
    // 5. SMOOTH BEHIND-THE-VEHICLE CHASE CAMERA
    // ------------------------------------------------------------------------
    const camDist = chaseCam.baseDist + THREE.MathUtils.clamp(absSpeed / 58, 0, 1) * chaseCam.speedDistBoost;
    const camHeight = chaseCam.height + s.heaveY * 0.45;
    _desiredPos.set(s.x - sinH * camDist, camHeight, s.z - cosH * camDist);
    _desiredTarget.set(
      s.x + sinH * chaseCam.lookAhead,
      chaseCam.lookHeight + s.heaveY * 0.45,
      s.z + cosH * chaseCam.lookAhead
    );

    const posAlpha = 1 - Math.exp(-7.2 * dt);
    const lookAlpha = 1 - Math.exp(-10.5 * dt);
    camera.position.lerp(_desiredPos, posAlpha);
    _currentLookAt.lerp(_desiredTarget, lookAlpha);
    camera.lookAt(_currentLookAt);

    if (camera.isPerspectiveCamera) {
      const targetFov = THREE.MathUtils.lerp(38, 51, THREE.MathUtils.clamp(absSpeed / 55, 0, 1));
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-5 * dt));
        camera.updateProjectionMatrix();
      }
    }

    const { gear: seqGear, rpmNorm } = soundEngine.updateDriveMotor(true, s.speed, s.throttle, isBraking);

    const now = state.clock.elapsedTime;
    if (onTelemetry && now - lastHudEmitRef.current > 0.05) {
      lastHudEmitRef.current = now;
      const mph = Math.round(absSpeed * 2.23694);
      const gear = isBraking
        ? 'BRK'
        : s.speed < -0.3
          ? 'R'
          : s.speed > 0.3
            ? `${seqGear}`
            : 'P';
      onTelemetry({ mph, gear, rpmNorm });
    }
  });

  return null;
}
